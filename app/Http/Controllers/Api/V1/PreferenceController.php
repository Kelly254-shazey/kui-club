<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Validation\Rule;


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

    //Update the authenticated student's preferences.
    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'locale' => [
                'sometimes',
                'string',
                'max:16',
            ],

            'timezone_name' => [
                'sometimes',
                'string',
                'timezone',
                'max:64',
            ],

            'email_notifications_enabled' => [
                'sometimes',
                'boolean',
            ],

            'in_app_notifications_enabled' => [
                'sometimes',
                'boolean',
            ],

            'digest_frequency' => [
                'sometimes',
                'string',
                Rule::in(['immediate', 'daily', 'weekly', 'none']),
            ],
        ]);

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
