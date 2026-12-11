<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ChangePasswordRequest;
use App\Support\ApiResponse;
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
            return ApiResponse::error(
                'The new password cannot be the same as the current password.',
                422,
                [
                    'password' => [
                        'The new password cannot be the same as the current password.',
                    ],
                ],
            );
        }

        if (! $isValidCurrentPassword) {
            return ApiResponse::error(
                'The current password is incorrect.',
                422,
                [
                    'current_password' => [
                        'The current password is incorrect.',
                    ],
                ],
            );
        }

        // Hash and save the new password.
        $user->password_hash = Hash::make($validated['password']);
        $user->save();

        // Revoke all existing Sanctum tokens.
        $user->tokens()->delete();

        return ApiResponse::success(
            null,
            'Password changed successfully. Please log in again.',
        );
    }
}
