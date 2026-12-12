<?php

namespace App\Services\Auth;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class ForgotPasswordService
{
    
    //Generate and email a password-reset link.   
    public function sendResetLink(string $email, ?string $ip = null): void
    {
        $email = strtolower(trim($email));

        // Generate the token before storing its hash.
        $token = bin2hex(random_bytes(32));
        $tokenHash = hash('sha256', $token);

        // Create the token and invalidate previous tokens atomically.
        $resetData = DB::transaction(function () use (
            $email,
            $ip,
            $tokenHash
        ) {
            // Lock the account while processing its reset request.
            $user = DB::table('users')
                ->where('email', $email)
                ->where('account_status', 'active')
                ->whereNotNull('email_verified_at')
                ->lockForUpdate()
                ->first();

            // Do not reveal whether an account exists.
            if (!$user) {
                return null;
            }

            // Invalidate previous unused password-reset tokens.
            DB::table('auth_tokens')
                ->where('user_id', $user->user_id)
                ->where('token_purpose', 'password_reset')
                ->whereNull('consumed_at')
                ->update([
                    'consumed_at' => DB::raw('UTC_TIMESTAMP(6)'),
                ]);

            // Store only the token hash.
            DB::table('auth_tokens')->insert([
                'user_id' => $user->user_id,
                'token_purpose' => 'password_reset',
                'token_hash' => $tokenHash,
                'expires_at' => DB::raw(
                    'UTC_TIMESTAMP(6) + INTERVAL 60 MINUTE'
                ),
                'created_at' => DB::raw('UTC_TIMESTAMP(6)'),
                'request_ip' => $ip ? inet_pton($ip) : null,
            ]);

            return [
                'user_id' => $user->user_id,
                'first_name' => $user->first_name,
                'email' => $user->email,
            ];
        });

        // Stop if the account is not eligible.
        if (!$resetData) {
            return;
        }

        try {
           // Build a password-reset link pointing to the React frontend.
            $resetUrl = rtrim(config('app.frontend_url'), '/')
                . '/reset-password?token=' . urlencode($token);

            // Send the password-reset email using the Blade template.
            Mail::send(
                'emails.password-reset',
                [
                    'firstName' => $resetData['first_name'],
                    'resetUrl' => $resetUrl,
                ],
                function ($message) use ($resetData) {
                    $message->to($resetData['email'])
                        ->subject('KUI Club Password Reset');
                }
            );

        } catch (Throwable $exception) {

            // Invalidate the token if email delivery fails.
            DB::table('auth_tokens')
                ->where('token_hash', $tokenHash)
                ->update([
                    'consumed_at' => DB::raw('UTC_TIMESTAMP(6)'),
                ]);

            // Never log the plain reset token.
            Log::error('Password reset email delivery failed.', [
                'user_id' => $resetData['user_id'],
                'exception_class' => get_class($exception),
            ]);
        }
    }
}
