<?php

namespace App\Services\Auth;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class LoginService
{
    // Authenticate a student using their registration number and password.
    public function login(
        array $validated,
        ?string $ip,
        ?string $userAgent
    ): array {
        // Normalize the registration number.
        //$registrationNo = trim($validated['registration_no']);
        //$email = trim($validated['email']);

        $identifier = trim($validated['identifier']);

        // Find the student account.
        $user = User::where('registration_no', $identifier)->orWhere('email', $identifier)->first();

        // Reject invalid credentials.
        if (
            ! $user ||
            ! Hash::check($validated['password'], $user->password_hash)
        ) {
            $this->recordSecurityEvent(
                $ip,
                $userAgent,
                $user?->user_id,
                'failure'
            );

            return [
                'status' => 401,
                'body' => [
                    'message' => 'Invalid registration number or password.',
                ],
            ];
        }

        // Only active, verified accounts can log in.
        if (
            $user->account_status !== 'active' ||
            $user->email_verified_at === null
        ) {
            $this->recordSecurityEvent(
                $ip,
                $userAgent,
                $user->user_id,
                'blocked'
            );

            return [
                'status' => 403,
                'body' => [
                    'message' => 'Your account is not currently available for login.',
                ],
            ];
        }

        // Update the last login timestamp.
        DB::table('users')
            ->where('user_id', $user->user_id)
            ->update([
                'last_login_at' => now('UTC'),
            ]);

        // Record successful authentication.
        $this->recordSecurityEvent(
            $ip,
            $userAgent,
            $user->user_id,
            'success'
        );

        // Generate a Sanctum personal access token.
        $token = $user->createToken('kui-api')->plainTextToken;

        return [
            'status' => 200,
            'body' => [
                'message' => 'Login successful.',
                'data' => [
                    'access_token' => $token,
                    'token_type' => 'Bearer',
                    'user' => [
                        'user_id' => $user->user_id,
                        'registration_no' => $user->registration_no,
                        'email' => $user->email,
                        'first_name' => $user->first_name,
                        'last_name' => $user->last_name,
                        'display_name' => $user->display_name,
                        'account_status' => $user->account_status,
                    ],
                ],
            ],
        ];
    }

    /**
     * Record login attempts for security auditing.
     */
    private function recordSecurityEvent(
        ?string $ip,
        ?string $userAgent,
        ?int $userId,
        string $outcome
    ): void {
        DB::table('security_events')->insert([
            'user_id' => $userId,
            'event_type' => 'login',
            'outcome' => $outcome,
            'ip_address' => $ip ? inet_pton($ip) : null,
            'user_agent_hash' => $userAgent
                ? hash('sha256', $userAgent)
                : null,
            'occurred_at' => now('UTC'),
        ]);
    }
}
