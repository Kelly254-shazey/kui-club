<?php

namespace App\Http\Controllers\Api\V1\Users;

use App\Http\Controllers\Controller;
use App\Http\Requests\Users\PreferenceRequest;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PreferenceController extends Controller
{
    // Retrieve the authenticated student's preferences.
    public function show(Request $request): JsonResponse
    {
        $preferences = $request->user()->preferences;

        return ApiResponse::success($preferences, 'Preferences retrieved successfully.');
    }

    // Update the authenticated student's preferences.
    public function update(PreferenceRequest $request): JsonResponse
    {
        $validated = $request->validated();

        if (empty($validated)) {
            return ApiResponse::error('Provide at least one preference to update.', 422);
        }

        $preferences = $request->user()
            ->preferences()
            ->updateOrCreate([], $validated);

        return ApiResponse::success(
            $preferences->fresh(),
            'Preferences updated successfully.',
        );
    }
}
