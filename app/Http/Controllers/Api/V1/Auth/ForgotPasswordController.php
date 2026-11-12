<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class ForgotPasswordController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:254'],
        ]);

        $email = strtolower(trim($validated['email']));

        $genericResponse = [
            'message' => 'Password reset email sent.',
        ];

        $user = User::where('email', $email)
            ->where('account_status', 'active')
            ->whereNotNull('email_verified_at')
            ->first();

        // Do not reveal whether an account exists.
        if (!$user) {
            return response()->json($genericResponse, 200);
        }

        $token = bin2hex(random_bytes(32));
        $tokenHash = hash('sha256', $token);

        $ip = $request->ip();

        // Invalidate previous unused password-reset tokens.
        DB::table('auth_tokens')
            ->where('user_id', $user->user_id)
            ->where('token_purpose', 'password_reset')
            ->whereNull('consumed_at')
            ->update([
                'consumed_at' => now('UTC'),
            ]);

        // Store only the token hash.
        DB::table('auth_tokens')->insert([
            'user_id' => $user->user_id,
            'token_purpose' => 'password_reset',
            'token_hash' => $tokenHash,
            'expires_at' => now('UTC')->addMinutes(60),
            'request_ip' => $ip ? inet_pton($ip) : null,
        ]);

        try {
            Mail::raw(
                "Hello {$user->first_name},\n\n"
                . "We received a request to reset your KUI Club password.\n\n"
                . "Your password reset token is:\n\n"
                . "{$token}\n\n"
                . "This token expires in 60 minutes and can only be used once.\n\n"
                . "If you did not request this reset, you can ignore this email.",
                function ($message) use ($user) {
                    $message->to($user->email)
                        ->subject('KUI Club Password Reset');
                }
            );
        } catch (Throwable $exception) {
            
            // Prevent use of a token that was not successfully emailed.
            DB::table('auth_tokens')
                ->where('token_hash', $tokenHash)
                ->update([
                    'consumed_at' => now('UTC'),
                ]);

            Log::error('Password reset email delivery failed.', [
                'exception_class' => get_class($exception),
            ]);
        }

        return response()->json($genericResponse, 200);
    }
}