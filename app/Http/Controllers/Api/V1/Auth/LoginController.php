<?php

namespace App\Http\Controllers\Api\V1\Auth;


use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class LoginController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:254'],
            'password' => ['required', 'string'],
        ]);

        $email = strtolower(trim($validated['email']));

        $user = User::where('email', $email)->first();

        // Reject invalid credentials.
        if (!$user || !Hash::check($validated['password'], $user->password_hash)) {
            $this->recordSecurityEvent(
                $request,
                $user?->user_id,
                'failure'
            );

            return response()->json([
                'message' => 'Invalid email or password.',
            ], 401);
        }

        // Only active, verified accounts can log in.
        if (
            $user->account_status !== 'active' ||
            $user->email_verified_at === null
        ) {
            $this->recordSecurityEvent(
                $request,
                $user->user_id,
                'blocked'
            );

            return response()->json([
                'message' => 'Your account is not currently available for login.',
            ], 403);
        }

        // Update the last login timestamp.
        DB::table('users')
            ->where('user_id', $user->user_id)
            ->update([
                'last_login_at' => now('UTC'),
            ]);

        $this->recordSecurityEvent(
            $request,
            $user->user_id,
            'success'
        );

        // Generate a Sanctum access token.
        $token = $user->createToken('kui-api')->plainTextToken;

        return response()->json([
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
        ], 200);
    }

    private function recordSecurityEvent(
        Request $request,
        ?int $userId,
        string $outcome
    ): void {
        $ip = $request->ip();

        DB::table('security_events')->insert([
            'user_id' => $userId,
            'event_type' => 'login',
            'outcome' => $outcome,
            'ip_address' => $ip ? inet_pton($ip) : null,
            'user_agent_hash' => $request->userAgent()
                ? hash('sha256', $request->userAgent())
                : null,
            'occurred_at' => now('UTC'),
        ]);
    }
}
