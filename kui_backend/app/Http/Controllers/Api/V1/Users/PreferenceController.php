<?php

namespace App\Http\Controllers\Api\V1\Users;

use App\Http\Controllers\Controller;
use App\Http\Requests\Users\PreferenceRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PreferenceController extends Controller
{
    // Retrieve the authenticated student's preferences.
    public function show(Request $request): JsonResponse
    {
        $preferences = $request->user()->preferences;

        return response()->json([
            'message' => 'Preferences retrieved successfully.',
            'data' => $preferences,
        ]);
    }

    // Update the authenticated student's preferences.
    public function update(PreferenceRequest $request): JsonResponse
    {
        $validated = $request->validated();

        if (empty($validated)) {
            return response()->json([
                'message' => 'Provide at least one preference to update.',
            ], 422);
        }

        $preferences = $request->user()
            ->preferences()
            ->updateOrCreate([], $validated);

        return response()->json([
            'message' => 'Preferences updated successfully.',
            'data' => $preferences->fresh(),
        ]);
    }
}
