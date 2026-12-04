<?php

namespace App\Services\Auth;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use RuntimeException;
use Throwable;

class RegistrationService
{
    /**
     * Register a new student and send an email verification link.
     *
     * The stored procedure handles the database registration logic.
     */
    public function register(array $validated): array
    {
        // Hash the password before storing it in the database.
        $passwordHash = Hash::make($validated['password']);

        // Generate a secure email verification token.
        $emailVerificationToken = bin2hex(random_bytes(32));

        // Store only the hashed verification token in the database.
        $emailTokenHash = hash('sha256', $emailVerificationToken);

        // Register the student using the existing stored procedure.
        $result = DB::select(
            'CALL sp_register_student(?, ?, ?, ?, ?, ?, ?)',
            [
                $validated['registration_no'],
                $validated['email'],
                $passwordHash,
                $validated['first_name'],
                $validated['last_name'],
                $validated['department_id'],
                $emailTokenHash,
            ]
        );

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
                function ($message) use ($validated) {
                    $message->to($validated['email'])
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
        ];
    }
}
