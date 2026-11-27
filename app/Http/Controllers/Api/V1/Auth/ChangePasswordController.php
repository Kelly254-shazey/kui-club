<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ChangePasswordRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class ChangePasswordController extends Controller
{
    public function update(ChangePasswordRequest $request): JsonResponse
    {
        $validated = $request->validated();

        DB::transaction(function () use ($request, $validated): void {
            $user = User::query()->where('user_id', $request->user()->user_id)->lockForUpdate()->firstOrFail();

            if ($validated['current_password'] === $validated['password']) {
                throw ValidationException::withMessages(['password' => 'The new password cannot be the same as the current password.']);
            }
            if (! Hash::check($validated['current_password'], $user->password_hash)) {
                throw ValidationException::withMessages(['current_password' => 'The current password is incorrect.']);
            }

            $user->password_hash = Hash::make($validated['password']);
            $user->save();
            $user->tokens()->delete();
        });

        return response()->json(['message' => 'Password changed successfully. Please log in again.']);
    }
}
