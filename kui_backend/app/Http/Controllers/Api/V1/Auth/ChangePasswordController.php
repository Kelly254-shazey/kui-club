<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ChangePasswordRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;

class ChangePasswordController extends Controller
{
    public function update(ChangePasswordRequest $request): JsonResponse
    {
        $validated = $request->validated();

        $user = $request->user();

        // Verify the current password.
        $isValidCurrentPassword = Hash::check($validated['current_password'], $user->password_hash);
        $isSamePassword = $validated['current_password'] === $validated['password'];

        if ($isSamePassword) {
            return response()->json([
                'message' => 'The new password cannot be the same as the current password.',
                'errors' => [
                    'password' => [
                        'The new password cannot be the same as the current password.',
                    ],
                ],
            ], 422);
        }

        if (! $isValidCurrentPassword) {
            return response()->json([
                'message' => 'The current password is incorrect.',
                'errors' => [
                    'current_password' => [
                        'The current password is incorrect.',
                    ],
                ],
            ], 422);
        }

        // Hash and save the new password.
        $user->password_hash = Hash::make($validated['password']);
        $user->save();

        // Revoke all existing Sanctum tokens.
        $user->tokens()->delete();

        return response()->json([
            'success' => true,
            'message' => 'Password changed successfully. Please log in again.',
            'data' => null
        ], 200);
    }
}
