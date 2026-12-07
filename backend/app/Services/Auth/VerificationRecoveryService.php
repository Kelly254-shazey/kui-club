<?php

namespace App\Services\Auth;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Config;
use RuntimeException;

class VerificationRecoveryService
{
    
    //Initiate email verification recovery for an existingunverified account.
    
    public function recover(
        string $email,
        string $registrationNo
    ): bool {
        $email = strtolower(trim($email));
        $registrationNo = trim($registrationNo);

        // Generate a new verification token.
        $plainToken = bin2hex(random_bytes(32));

        // Store only the token hash in the database.
        $tokenHash = hash('sha256', $plainToken);

        $user = DB::transaction(function () use (
            $email,
            $registrationNo,
            $tokenHash
        ) {
            // Lock the matching account while recovery is initiated.
            $user = DB::table('users')
                ->where('email', $email)
                ->where('registration_no', $registrationNo)
                ->where('account_status', 'pending_verification')
                ->whereNull('email_verified_at')
                ->lockForUpdate()
                ->first();

            // Do not recover an account if the details do not match.
            if (!$user) {
                return null;
            }

            // Invalidate previous unused email verification tokens.
            DB::table('auth_tokens')
                ->where('user_id', $user->user_id)
                ->where('token_purpose', 'email_verification')
                ->whereNull('consumed_at')
                ->update([
                    'consumed_at' => DB::raw('UTC_TIMESTAMP(6)'),
                ]);

            // Store the new verification token hash.
            DB::table('auth_tokens')->insert([
                'user_id' => $user->user_id,
                'token_purpose' => 'email_verification',
                'token_hash' => $tokenHash,
                'expires_at' => DB::raw(
                    'UTC_TIMESTAMP(6) + INTERVAL 24 HOUR'
                ),
                'created_at' => DB::raw('UTC_TIMESTAMP(6)'),
            ]);

            return $user;
        });

        // Account details did not match an eligible account.
        if (!$user) {
            return false;
        }

        // Build the frontend verification URL.
        $verificationUrl = rtrim(
            Config::get('app.frontend_url'),
            '/'
        ) . '/verify-email?token=' . urlencode($plainToken);

        try {
            // Send the verification email using the existing template.
            Mail::send(
                'emails.customer-email-verification',
                ['verificationUrl' => $verificationUrl],
                function ($message) use ($user) {
                    $message->to($user->email)
                        ->subject('Verify Your KUI Club Email');
                }
            );
        } catch (\Throwable $exception) {
            // Invalidate the newly created token if email delivery fails.
            DB::table('auth_tokens')
                ->where('token_hash', $tokenHash)
                ->whereNull('consumed_at')
                ->update([
                    'consumed_at' => DB::raw('UTC_TIMESTAMP(6)'),
                ]);

            // Never log the plain verification token.
            Log::error('Verification recovery email failed.', [
                'user_id' => $user->user_id,
                'exception' => $exception->getMessage(),
            ]);

            throw new RuntimeException(
                'Unable to send verification email.',
                0,
                $exception
            );
        }

        return true;
    }
}
