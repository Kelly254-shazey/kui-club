<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MeController extends Controller
{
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
}
