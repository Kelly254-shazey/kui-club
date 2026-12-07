<?php

namespace App\Services\Auth;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class ResendVerificationService
{
    // Resend the email verification link.  
    public function resend(string $email, ?string $ip = null): void
    {
        $email = strtolower(trim($email));

        // Find the account and issue a new token only when eligible.
        $verificationData = DB::transaction(function () use ($email, $ip) {

            // Lock the user record to prevent concurrent token updates.
            $user = DB::table('users')
                ->where('email', $email)
                ->lockForUpdate()
                ->first();

            // Do not reveal whether an account exists.
            if (
                !$user ||
                $user->account_status !== 'pending_verification' ||
                $user->email_verified_at !== null
            ) {
                return null;
            }

            // Generate a secure random verification token.
            $plainToken = bin2hex(random_bytes(32));

            // Store only the SHA-256 hash.
            $tokenHash = hash('sha256', $plainToken);

            // Invalidate previous unused verification tokens.
            DB::table('auth_tokens')
                ->where('user_id', $user->user_id)
                ->where('token_purpose', 'email_verification')
                ->whereNull('consumed_at')
                ->update([
                    'consumed_at' => DB::raw('UTC_TIMESTAMP(6)'),
                ]);

            // Store the new verification token.
            DB::table('auth_tokens')->insert([
                'user_id' => $user->user_id,
                'token_purpose' => 'email_verification',
                'token_hash' => $tokenHash,
                'expires_at' => DB::raw(
                    'UTC_TIMESTAMP(6) + INTERVAL 24 HOUR'
                ),
                'created_at' => DB::raw('UTC_TIMESTAMP(6)'),
                'request_ip' => $ip ? inet_pton($ip) : null,
            ]);

            return [
                'user_id' => $user->user_id,
                'email' => $user->email,
                'token' => $plainToken,
            ];
        });

        // No email is sent when the account is not eligible.
        if (!$verificationData) {
            return;
        }

        try {
            // Build the frontend verification URL.
            $verificationUrl = rtrim(
                config('app.frontend_url'),
                '/'
            ) . '/verify-email?token=' . urlencode(
                $verificationData['token']
            );

            // Send the verification email using the existing template.
            Mail::send(
                'emails.customer-email-verification',
                ['verificationUrl' => $verificationUrl],
                function ($message) use ($verificationData) {
                    $message
                        ->to($verificationData['email'])
                        ->subject('Verify Your KUI Club Email');
                }
            );

        } catch (Throwable $exception) {

            // Never log the plain verification token.
            Log::error('Failed to resend KUI Club verification email.', [
                'user_id' => $verificationData['user_id'],
                'error' => $exception->getMessage(),
            ]);
        }
    }
}