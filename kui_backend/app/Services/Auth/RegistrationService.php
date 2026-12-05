<?php

namespace App\Services\Auth;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Illuminate\Database\QueryException;
use Throwable;

class RegistrationService
{
    /**
     * Register a new student or initiate recovery for an
     * existing unverified account with matching details.
     */
    public function register(array $validated): array
    {
        // Normalize the submitted identity details.
        $email = strtolower(trim($validated['email']));
        $registrationNo = trim($validated['registration_no']);

        // Check whether an account already exists for this email and registration number.
        $account = DB::table('users')
            ->where('email', $email)
            ->where('registration_no', $registrationNo)
            ->first();

        // The account already exists and has been verified.
        if ($account && $account->email_verified_at !== null) {
            throw ValidationException::withMessages([
                'email' => 'This account is already registered and verified. Please log in.',
            ]);
        }

        // The account exists but has not been verified,initiate verification recovery.
        if (
            $account
            && $account->email_verified_at === null
            && $account->account_status === 'pending_verification'
        ) {

            $recoveryService = app(VerificationRecoveryService::class);

                $recovered = $recoveryService->recover(
                    $email,
                    $registrationNo
                );
                
            if ($recovered) {
                return [
                    'user_id' => $account->user_id,
                    'account_status' => $account->account_status,
                    'manual_approval_required' =>
                        (bool) $account->manual_approval_required,
                    'verification_resent' => true,
                ];
            }
        }

        // Hash the password before storing it in the database.
        $passwordHash = Hash::make($validated['password']);

        // Generate a secure email verification token.
        $emailVerificationToken = bin2hex(random_bytes(32));

        // Store only the hashed verification token in the database.
        $emailTokenHash = hash('sha256', $emailVerificationToken);

        try {
            // Register the student using the existing stored procedure.
            $result = DB::select(
                'CALL sp_register_student(?, ?, ?, ?, ?, ?, ?)',
                [
                    $registrationNo,
                    $email,
                    $passwordHash,
                    $validated['first_name'],
                    $validated['last_name'],
                    $validated['department_id'],
                    $emailTokenHash,
                ]
            );

        } catch (QueryException $e) {

            // Extract the database error message for internal classification.
            $databaseMessage = $e->errorInfo[2] ?? '';

            // Handle known registration policy violations.
            if (str_contains(
                $databaseMessage,
                'This email domain is not approved for KUI registration.'
            )) {
                throw ValidationException::withMessages([
                    'email' => 'This email domain is not approved for KUI registration.',
                ]);
            }

            // Log unexpected database errors without exposing SQL details.
            Log::error('Student registration database operation failed.', [
                'exception' => get_class($e),
                'sql_state' => $e->errorInfo[0] ?? null,
                'error_code' => $e->errorInfo[1] ?? null,
            ]);

            throw new RuntimeException(
                'Registration failed. Please try again.'
            );
        }

        $registration = $result[0] ?? null;

        // Ensure the stored procedure returned the expected fields.
        if (
            $registration === null
            || ! isset(
                $registration->user_id,
                $registration->account_status,
                $registration->manual_approval_required
            )
        ) {
            Log::error(
                'Student registration procedure returned an unexpected result.'
            );

            throw new RuntimeException(
                'Registration failed. Please try again.'
            );
        }

        // Build the frontend email verification URL.
        $verificationUrl = rtrim(
            config('app.frontend_url'),
            '/'
        ) . '/verify-email?token=' . urlencode($emailVerificationToken);

        // Send the original token to the student's email.
        try {
            Mail::send(
                'emails.customer-email-verification',
                [
                    'verificationUrl' => $verificationUrl,
                ],
                function ($message) use ($email) {
                    $message->to($email)
                        ->subject('Verify Your KUI Club Email');
                }
            );
        } catch (Throwable $e) {
            // Log the failure without exposing the verification token.
            Log::error(
                'Failed to send email verification: ' . $e->getMessage()
            );

            throw new RuntimeException(
                'Failed to send verification email. Please contact support.',
                0,
                $e
            );
        }

        // Return registration data to the controller.
        return [
            'user_id' => $registration->user_id,
            'account_status' => $registration->account_status,
            'manual_approval_required' =>
                (bool) $registration->manual_approval_required,
            'verification_resent' => false,
        ];
    }
}
