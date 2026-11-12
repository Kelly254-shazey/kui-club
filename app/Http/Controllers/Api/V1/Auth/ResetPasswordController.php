<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;

class ResetPasswordController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => [
                'required',
                'string',
                'size:64',
                'regex:/\A[a-fA-F0-9]{64}\z/',
            ],
            'password' => [
                'required',
                'string',
                'min:8',
                'confirmed',
            ],
        ]);

        $tokenHash = hash('sha256', $validated['token']);
        $passwordHash = Hash::make($validated['password']);

        try {
            // Let the stored procedure validate and consume the token.
            $result = DB::select(
                'CALL sp_reset_password_with_token(?, ?)',
                [$tokenHash, $passwordHash]
            );

            if (empty($result)) {
                Log::error('Password reset procedure returned no result.');

                return response()->json([
                    'message' => 'Unable to reset your password.',
                ], 500);
            }

            $userId = $result[0]->user_id;

            // Revoke all Laravel Sanctum access tokens.
            $user = User::find($userId);

            if ($user) {
                $user->tokens()->delete();
            }

            return response()->json([
                'message' => 'Password reset successfully. Please log in with your new password.',
            ], 200);

        } catch (QueryException $exception) {

            $sqlState = $exception->errorInfo[0] ?? $exception->getCode();

            if ($sqlState === '45000') {
                return response()->json([
                    'message' => 'The reset token is invalid, expired, or already used.',
                ], 422);
            }

            Log::error('Unexpected password reset database error.', [
                'exception_class' => get_class($exception),
            ]);

            return response()->json([
                'message' => 'An error occurred while resetting your password.',
            ], 500);
        }
    }
}
