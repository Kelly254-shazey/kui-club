<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Foundation\Auth\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProfileController extends Controller
{

     public function index(): JsonResponse
    {
        $users = User::all();
        return response()->json([
            'message' => 'Users retrieved successfully.',
            'data' => $users
        ],200);
    }

    public function show(Request $request): JsonResponse
    {
        $user = $request->user()->load([
            'department',
            'profile',
            'preferences',
        ]);

        return response()->json([
            'message' => 'User profile retrieved successfully.',
            'data' => [
                'user' => [
                    'user_id' => $user->user_id,
                    'registration_no' => $user->registration_no,
                    'email' => $user->email,
                    'first_name' => $user->first_name,
                    'last_name' => $user->last_name,
                    'display_name' => $user->display_name,
                    'account_status' => $user->account_status,
                    'email_verified_at' => $user->email_verified_at,
                    'last_login_at' => $user->last_login_at,
                ],

                'department' => $user->department ? [
                    'department_id' => $user->department->department_id,
                    'department_code' => $user->department->department_code,
                    'department_name' => $user->department->department_name,
                ] : null,

                'profile' => $user->profile ? [
                    'bio' => $user->profile->bio,
                    'avatar_storage_key' => $user->profile->avatar_storage_key,
                    'website_url' => $user->profile->website_url,
                    'github_url' => $user->profile->github_url,
                    'linkedin_url' => $user->profile->linkedin_url,
                    'portfolio_url' => $user->profile->portfolio_url,
                    'interests' => $user->profile->interests,
                ] : null,

                'preferences' => $user->preferences ? [
                    'locale' => $user->preferences->locale,
                    'timezone_name' => $user->preferences->timezone_name,
                    'email_notifications_enabled' => $user->preferences->email_notifications_enabled,
                    'in_app_notifications_enabled' => $user->preferences->in_app_notifications_enabled,
                    'digest_frequency' => $user->preferences->digest_frequency,
                ] : null,
            ],
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'first_name' => ['sometimes', 'nullable', 'string', 'max:100'],
            'last_name' => ['sometimes', 'nullable', 'string', 'max:100'],
            'bio' => ['sometimes', 'nullable', 'string', 'max:1000'],

            'avatar_storage_key' => [
                'sometimes', 'nullable', 'string', 'max:500'
            ],

            'website_url' => [
                'sometimes', 'nullable', 'url', 'max:500'
            ],

            'github_url' => [
                'sometimes', 'nullable', 'url', 'max:500'
            ],

            'linkedin_url' => [
                'sometimes', 'nullable', 'url', 'max:500'
            ],

            'portfolio_url' => [
                'sometimes', 'nullable', 'url', 'max:500'
            ],

            'interests' => [
                'sometimes', 'nullable', 'array', 'max:20'
            ],

            'interests.*' => [
                'string', 'max:50'
            ],
        ]);

        // Create the profile if it does not exist,
        // otherwise update the existing profile.
        $user = $request->user();
        $profile = $user
            ->profile()
            ->updateOrCreate([], $validated);

        $user->update([
        'first_name' => $validated['first_name'] ??$user->first_name,
        'last_name' => $validated['last_name'] ?? $user->last_name
        ]);

        return response()->json([
            'message' => 'Profile updated successfully.',
            'data' => [
                'firtname' => $user->first_name,
                'lastname' => $user->last_name,
                'bio' => $profile->bio,
                'avatar_storage_key' => $profile->avatar_storage_key,
                'website_url' => $profile->website_url,
                'github_url' => $profile->github_url,
                'linkedin_url' => $profile->linkedin_url,
                'portfolio_url' => $profile->portfolio_url,
                'interests' => $profile->interests,
            ],
        ], 200);
    }
}
