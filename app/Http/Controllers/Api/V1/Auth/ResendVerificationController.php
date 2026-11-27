<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ForgotPasswordRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class ResendVerificationController extends Controller
{
    public function store(ForgotPasswordRequest $request): JsonResponse
    {
        $email = strtolower(trim($request->validated()['email']));
        $token = bin2hex(random_bytes(32));
        $hash = hash('sha256', $token);
        $userId = DB::transaction(function () use ($email, $hash, $request) {
            $user = DB::table('users')->where('email', $email)->where('account_status', 'pending_verification')->lockForUpdate()->first();
            if (! $user) {
                return null;
            }
            DB::table('auth_tokens')->where('user_id', $user->user_id)->where('token_purpose', 'email_verification')->whereNull('consumed_at')->update(['consumed_at' => now('UTC')]);
            DB::table('auth_tokens')->insert(['user_id' => $user->user_id, 'token_purpose' => 'email_verification', 'token_hash' => $hash, 'expires_at' => now('UTC')->addDay(), 'request_ip' => $request->ip() ? inet_pton($request->ip()) : null]);

            return $user->user_id;
        });
        if ($userId !== null) {
            try {
                Mail::raw("Please verify your email using the following token:\n\n{$token}\n\nThis token will expire in 24 hours.", function ($message) use ($email) {
                    $message->to($email)->subject('Email Verification');
                });
            } catch (Throwable $exception) {
                DB::table('auth_tokens')->where('token_hash', $hash)->update(['consumed_at' => now('UTC')]);
                Log::error('Verification email delivery failed.', ['exception_class' => $exception::class]);
            }
        }

        return response()->json(['message' => 'If your account needs verification, check your email for instructions.']);
    }
}
