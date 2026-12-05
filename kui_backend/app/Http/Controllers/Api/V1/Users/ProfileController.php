<?php

namespace App\Http\Controllers\Api\V1\Users;

use App\Http\Controllers\Controller;
use App\Http\Requests\Users\ProfileRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProfileController extends Controller
{
    public function index(): JsonResponse
    {
        $users = User::query()
            ->get([
                'user_id',
                'registration_no',
                'email',
                'first_name',
                'last_name',
                'display_name',
                'account_status',
                'department_id',
            ]);

        return response()->json([
            'message' => 'Users retrieved successfully.',
            'data' => $users,
        ], 200);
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

    public function update(ProfileRequest $request): JsonResponse
    {
        $validated = $request->validated();

        // Create the profile if it does not exist,
        // otherwise update the existing profile.
        $user = $request->user();
        $profile = $user
            ->profile()
            ->updateOrCreate([], $validated);

        $user->update([
            'first_name' => $validated['first_name'] ?? $user->first_name,
            'last_name' => $validated['last_name'] ?? $user->last_name,
        ]);

        return response()->json([
            'message' => 'Profile updated successfully.',
            'data' => [
                'firstname' => $user->first_name,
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
