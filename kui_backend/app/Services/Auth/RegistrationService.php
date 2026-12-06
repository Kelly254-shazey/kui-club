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
    /*
    Register a new student or initiate recovery for an
     existing unverified account with matching details.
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

            // Log unexpected database errors.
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

        DB::table('users')->insertGetId([
            'display_name' => trim($validated['display_name'] ?? $validated['first_name']),
        ]);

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

    
    /*
    Register a trusted contributor.
    Their account requires email verification and administrator approval.
    */
    public function registerContributor(array $validated): array
    {
        // Normalize the contributor's email address.
        $email = strtolower(trim($validated['email']));

        // Extract the email domain.
        $emailDomain = substr(strrchr($email, '@'), 1);

        // Retrieve the global email policy for this domain.
        // A global policy must have department_id set to NULL.
        $policy = DB::table('email_domain_policies')
            ->where('email_domain', $emailDomain)
            ->whereNull('department_id')
            ->first();

        // Ensure the email domain has an approved global policy.
        if (! $policy || ! $policy->is_allowed) {
            throw ValidationException::withMessages([
                'email' => 'This email domain is not approved for trusted contributor registration.',
            ]);
        }

        // Contributors must not be required to provide a student registration number.
        if ($policy->requires_registration_no) {
            throw ValidationException::withMessages([
                'email' => 'This email domain requires student registration. It cannot be used for contributor registration.',
            ]);
        }

        // Every trusted contributor must undergo administrator approval.
        if (! $policy->requires_manual_approval) {
            throw ValidationException::withMessages([
                'email' => 'This email domain is not configured for manual contributor approval.',
            ]);
        }

        // Prevent an existing account from registering again with the same email.
        $existingAccount = DB::table('users')
            ->where('email', $email)
            ->first();

        if ($existingAccount) {
            throw ValidationException::withMessages([
                'email' => 'An account already exists with this email address. Please log in or contact an administrator.',
            ]);
        }

        // Generate a secure email verification token.
        $emailVerificationToken = bin2hex(random_bytes(32));

        // Store only the SHA-256 hash of the token.
        $emailTokenHash = hash('sha256', $emailVerificationToken);

        try {
            // Create the contributor account and verification token atomically.
            $userId = DB::transaction(function () use (
                $validated,
                $email,
                $emailTokenHash
            ) {
                // Create the contributor account.
                $userId = DB::table('users')->insertGetId([
                    'registration_no' => null,
                    'email' => $email,
                    'password_hash' => Hash::make($validated['password']),
                    'first_name' => trim($validated['first_name']),
                    'last_name' => trim($validated['last_name']),
                    'display_name' => trim($validated['display_name'] ?? $validated['first_name']),
                    'department_id' => null,

                    // Contributors must verify their email and await approval.
                    'account_status' => 'pending_verification',
                    'manual_approval_required' => true,
                    'email_verified_at' => null,
                ]);

                // Store the hashed email verification token.
                DB::table('auth_tokens')->insert([
                    'user_id' => $userId,
                    'token_purpose' => 'email_verification',
                    'token_hash' => $emailTokenHash,
                    'expires_at' => now()->addHours(24),
                ]);

                // Create default user preferences.
                // Other preference fields use their database defaults.
                DB::table('user_preferences')->insert([
                    'user_id' => $userId,
                ]);

                return (int) $userId;
            });

        } catch (QueryException $e) {
            // Log database errors without exposing sensitive SQL information.
            Log::error('Trusted contributor registration database operation failed.', [
                'exception' => get_class($e),
                'sql_state' => $e->errorInfo[0] ?? null,
                'error_code' => $e->errorInfo[1] ?? null,
            ]);

            // Handle a possible duplicate email caused by a concurrent request.
            if (($e->errorInfo[1] ?? null) == 1062) {
                throw ValidationException::withMessages([
                    'email' => 'An account already exists with this email address.',
                ]);
            }

            throw new RuntimeException(
                'Contributor registration failed. Please try again.',
                0,
                $e
            );
        }

        // Construct the frontend email verification URL.
        $verificationUrl = rtrim(
            config('app.frontend_url'),
            '/'
        ) . '/verify-email?token=' . urlencode($emailVerificationToken);

        // Send the verification email after the database transaction commits.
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
            // Never log the original verification token.
            Log::error('Failed to send trusted contributor verification email.', [
                'user_id' => $userId,
                'exception' => get_class($e),
                'message' => $e->getMessage(),
            ]);

            throw new RuntimeException(
                'Your account was created, but the verification email could not be sent. Please contact support.',
                0,
                $e
            );
        }

        // Return only safe registration information.
        return [
            'user_id' => $userId,
            'account_status' => 'pending_verification',
            'manual_approval_required' => true,
            'verification_resent' => false,
        ];
    }

}
