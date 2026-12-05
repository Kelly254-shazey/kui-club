<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ResetPasswordRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;

class ResetPasswordController extends Controller
{
    public function store(ResetPasswordRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $tokenHash = hash('sha256', $validated['token']);
        $passwordHash = Hash::make($validated['password']);

        $result = DB::select(
            'CALL sp_reset_password_with_token(?, ?)',
            [$tokenHash, $passwordHash]
        );

        if (empty($result)) {
            Log::error('Password reset procedure returned no result.');

            return response()->json([
                'success' => false,
                'message' => 'Unable to reset your password.',
            ], 500);
        }

        $userId = $result[0]->user_id;

        $user = User::find($userId);

        if ($user) {
            $user->tokens()->delete();
        }

        return response()->json([
            'message' => 'Password reset successfully. Please log in with your new password.',
        ], 200);
    }
}
