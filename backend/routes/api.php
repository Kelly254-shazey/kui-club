<?php

use App\Http\Controllers\Api\V1\Academic\DepartmentController;
use App\Http\Controllers\Api\V1\Academic\EmailDomainPolicyController;
use App\Http\Controllers\Api\V1\AcademicResources\AcademicResourceController;
use App\Http\Controllers\Api\V1\AcademicResources\ResourceCategoryController;
use App\Http\Controllers\Api\V1\Admin\AdminDashboardController;
use App\Http\Controllers\Api\V1\Admin\AdminSettingsController;
use App\Http\Controllers\Api\V1\Admin\FeatureFlagController;
use App\Http\Controllers\Api\V1\Admin\TrustedContributorController;
use App\Http\Controllers\Api\V1\Api\StatusController;
use App\Http\Controllers\Api\V1\Auth\ChangePasswordController;
use App\Http\Controllers\Api\V1\Auth\ForgotPasswordController;
use App\Http\Controllers\Api\V1\Auth\LoginController;
use App\Http\Controllers\Api\V1\Auth\LogoutController;
use App\Http\Controllers\Api\V1\Auth\RegisterController;
use App\Http\Controllers\Api\V1\Auth\ResendVerificationController;
use App\Http\Controllers\Api\V1\Auth\ResetPasswordController;
use App\Http\Controllers\Api\V1\Auth\VerifyEmailController;
use App\Http\Controllers\Api\V1\Discussions\DiscussionController;
use App\Http\Controllers\Api\V1\Events\EventController;
use App\Http\Controllers\Api\V1\Groups\GroupController;
use App\Http\Controllers\Api\V1\Groups\GroupMembershipController;
use App\Http\Controllers\Api\V1\Membership\MembershipController;
use App\Http\Controllers\Api\V1\Membership\MembershipPaymentWebhookController;
use App\Http\Controllers\Api\V1\Moderation\ContentReportController;
use App\Http\Controllers\Api\V1\Moderation\ModerationActionController;
use App\Http\Controllers\Api\V1\Moderation\ModerationAppealController;
use App\Http\Controllers\Api\V1\Moderation\ModerationQueueController;
use App\Http\Controllers\Api\V1\Notifications\NotificationController;
use App\Http\Controllers\Api\V1\Projects\ProjectCommentController;
use App\Http\Controllers\Api\V1\Projects\ProjectController;
use App\Http\Controllers\Api\V1\Projects\ProjectIdeaController;
use App\Http\Controllers\Api\V1\Projects\ProjectMediaController;
use App\Http\Controllers\Api\V1\Rbac\RbacController;
use App\Http\Controllers\Api\V1\Users\PreferenceController;
use App\Http\Controllers\Api\V1\Users\ProfileController;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/status', [StatusController::class, 'index']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', function (Request $request) {
        return ApiResponse::success($request->user(), 'Authenticated user retrieved successfully.');
    });
});

Route::prefix('v1')->group(function () {

    Route::prefix('auth')->group(function () {
        Route::middleware('throttle:5,1')->group(function () {
            Route::post('/register', [RegisterController::class, 'store']);
            Route::post('/register/contributor', [RegisterController::class, 'storeContributor']);
            Route::post('/verify-email', [VerifyEmailController::class, 'store']);
            Route::post('/login', [LoginController::class, 'store']);
            Route::post('/forgot-password', [ForgotPasswordController::class, 'store']);
            Route::post('/reset-password', [ResetPasswordController::class, 'store']);
            Route::post('/resend-verification', [ResendVerificationController::class, 'store']);
        });

        Route::middleware('auth:sanctum')->group(function () {
            Route::post('/logout', [LogoutController::class, 'store']);
            Route::patch('/password', [ChangePasswordController::class, 'update']);
        });
    });

    Route::prefix('users')->middleware('auth:sanctum')->group(function () {
        Route::get('/', [ProfileController::class, 'index'])
            ->middleware('permission:users.manage');
        Route::patch('/profile', [ProfileController::class, 'update']);
        Route::get('/profile', [ProfileController::class, 'show']);
        Route::get('/preferences', [PreferenceController::class, 'show']);
        Route::patch('/preferences', [PreferenceController::class, 'update']);
    });

    Route::prefix('rbac')->middleware('auth:sanctum')->group(function () {
        Route::get('/roles', [RbacController::class, 'roles']);
        Route::get('/my-access', [RbacController::class, 'myAccess']);

        Route::middleware('permission:rbac.assign')->group(function () {
            Route::post('/assign-role', [RbacController::class, 'assignRole']);
            Route::post('/revoke-role', [RbacController::class, 'revokeRole']);

        });

        Route::middleware('permission:rbac.assign_privileged')->group(function () {
            Route::post('/overrides', [RbacController::class, 'createOverride']);
            Route::get('/{userId}/overrides', [RbacController::class,
                'userOverrides']);
            Route::patch('/overrides/{overrideId}/revoke', [RbacController::class, 'revokeOverride']);
        });
    });

    Route::prefix('resources')->group(function () {
        Route::get('/', [AcademicResourceController::class, 'index']);
        Route::get('/categories', [ResourceCategoryController::class, 'index']);
        Route::get('/{contentId}', [AcademicResourceController::class, 'show']
        )->whereNumber('contentId');

        Route::middleware('auth:sanctum')->group(function () {
            Route::post('/', [AcademicResourceController::class, 'store'])
                ->middleware(['permission:resources.upload', 'permission:content.publish_own']);
            Route::patch('/{contentId}', [AcademicResourceController::class, 'update']);
            Route::delete('/{contentId}', [AcademicResourceController::class, 'destroy']);
            Route::get('/{contentId}/download/{attachmentId}', [AcademicResourceController::class, 'download']);
        });
    });

    Route::prefix('projects')->group(function () {

        Route::middleware('auth:sanctum')->group(function () {

            Route::post('/', [ProjectController::class, 'store']);
            Route::get('/', [ProjectController::class, 'index']);
            Route::get('/{id}', [ProjectController::class, 'show'])
                ->whereNumber('id');
            Route::put('/{id}', [ProjectController::class, 'update'])
                ->whereNumber('id');
            Route::delete('/{id}', [ProjectController::class, 'destroy']);
            Route::post('/{id}/publish', [ProjectController::class, 'publish']);

            // media routes
            Route::post('/{projectId}/media', [ProjectMediaController::class, 'store']);
            Route::get('/{projectId}/media', [ProjectMediaController::class, 'index']);
            Route::delete('/{projectId}/media/{mediaId}', [ProjectMediaController::class, 'destroy']);

            // comment routes
            Route::post('/{projectId}/comments', [ProjectCommentController::class, 'store']);
            Route::get('/{projectId}/comments', [ProjectCommentController::class, 'index']);
            Route::put('/{projectId}/comments/{commentId}', [ProjectCommentController::class, 'update']);
            Route::delete('/{projectId}/comments/{commentId}', [ProjectCommentController::class, 'destroy']);
            Route::post('/{id}/ratings', [ProjectController::class, 'rate']);
        });

        Route::get('/{id}/ratings', [ProjectController::class, 'ratings']);

    });

    Route::prefix('ideas')->group(function () {

        Route::middleware('auth:sanctum')->group(function () {
            Route::post('/', [ProjectIdeaController::class, 'store']);
            Route::post('/{id}/publish', [ProjectIdeaController::class, 'publish'])->whereNumber('id');
            Route::put('/{id}', [ProjectIdeaController::class, 'update'])->whereNumber('id');
            Route::delete('/{id}', [ProjectIdeaController::class, 'destroy'])->whereNumber('id');
            Route::post('/{id}/request-collaboration', [ProjectIdeaController::class, 'requestCollaboration',
            ])->whereNumber('id')->middleware('permission:collaboration.request');
            Route::put('/collaboration-requests/{id}', [ProjectIdeaController::class, 'reviewCollaborationRequest'])->whereNumber('id');
            Route::get('/collaboration-requests', [ProjectIdeaController::class, 'myCollaborationRequests']);
            Route::get('/{id}/collaboration-requests', [ProjectIdeaController::class, 'incomingCollaborationRequests',
            ])->whereNumber('id');
            Route::put('/invitations/{id}/respond', [ProjectIdeaController::class, 'respondToInvitation',
            ])->whereNumber('id');
            Route::post('/{id}/invitations/send', [ProjectIdeaController::class, 'sendInvitation']);
        });

        Route::get('/', [ProjectIdeaController::class, 'index']);
        Route::get('/{id}', [ProjectIdeaController::class, 'show'])
            ->whereNumber('id');

    });

    Route::prefix('events')->group(function () {

        Route::middleware('auth:sanctum')->group(function () {
            Route::post('/{eventId}/register', [EventController::class, 'register']);
            Route::post('/', [EventController::class, 'store']);
            Route::patch('/{eventId}/publish', [EventController::class, 'publish']);

            // cancel event
            Route::patch('/{eventId}/cancel', [EventController::class, 'cancel']);
            // update event
            Route::put('/{eventId}', [EventController::class, 'update']);

            // Cancel event registration
            Route::patch('/{registrationId}/cancel-registrations', [EventController::class, 'cancelRegistration']);
            Route::post('/{eventId}/invitations', [EventController::class, 'inviteUser']);
            Route::patch('/{invitationId}/respond', [EventController::class, 'respondToInvitation']);
            Route::get('/my-event-invitations', [EventController::class, 'myInvitations']);
            Route::get('/my-sent-event-invitations', [EventController::class, 'sentInvitations']);
            Route::delete('/{eventId}', [EventController::class, 'destroy']);
        });

        Route::get('/', [EventController::class, 'index']);
        Route::get('/{eventId}', [EventController::class, 'show']);
    });

    Route::prefix('groups')->group(function () {

        Route::middleware('auth:sanctum')->group(function () {

            Route::post('/', [GroupController::class, 'store']);
            Route::post('/{groupId}/join-requests', [GroupMembershipController::class, 'requestToJoin']);
            Route::patch('/join-requests/{requestId}/review', [GroupMembershipController::class, 'reviewRequest']);
            Route::post('/{groupId}/leave', [GroupMembershipController::class, 'leaveGroup']);
            Route::patch('/{groupId}/leadership', [GroupMembershipController::class, 'transferLeadership']);
            Route::put('/{groupId}', [GroupController::class, 'update']);
            Route::get('/{groupId}/join-requests', [GroupMembershipController::class, 'pendingRequests']);
            Route::get('/{groupId}/members', [GroupController::class, 'members']);

            Route::delete('/{groupId}/members', [GroupMembershipController::class, 'removeMember']);
            Route::patch('/{groupId}/co-leader', [GroupMembershipController::class, 'assignCoLeader']);

        });
        Route::get('/', [GroupController::class, 'index']);
        Route::get('/{groupId}', [GroupController::class, 'show']);
    });

    Route::prefix('discussions')->group(function () {
        Route::middleware('auth:sanctum')->group(function () {

            // General forum
            Route::get('/forum', [DiscussionController::class, 'forumThreads']);

            // Create a thread
            Route::post('/threads', [DiscussionController::class, 'storeThread']);

            // Group discussions
            Route::get('/groups/{groupId}', [DiscussionController::class, 'groupThreads']);

            // Thread posts and replies
            Route::get('/threads/{threadId}/posts', [DiscussionController::class, 'threadPosts']);

            Route::post('/threads/{threadId}/posts', [DiscussionController::class, 'storePost']);
            Route::patch('/posts/{postId}', [DiscussionController::class, 'updatePost']);
            Route::post('/content/{contentId}/moderate', [DiscussionController::class, 'moderateContent']);
        });
    });

    Route::prefix('membership')->group(function () {

        Route::middleware('auth:sanctum')->group(function () {
            Route::post('/checkout', [MembershipController::class, 'initiateCheckout']);

        });
        Route::post('/payments', [MembershipPaymentWebhookController::class, 'handle']
        )->middleware('throttle:10,1')
            ->name('membership.payments.webhook');
        Route::get('/plans', [MembershipController::class, 'plans']);
    });

    Route::prefix('admin')->group(function () {
        Route::middleware('auth:sanctum')->group(function () {
            Route::middleware('permission:users.manage')->group(function () {
                Route::get('/dashboard', [AdminDashboardController::class, 'index']);
                Route::post('/trusted-contributors/approve', [TrustedContributorController::class, 'approve']);
                Route::get('/trusted-contributors/pending', [TrustedContributorController::class, 'pending']);
            });

            Route::middleware('permission:settings.manage')->group(function () {

                // Create a department.
                Route::post(
                    '/departments',
                    [DepartmentController::class, 'store']
                );
                // Update a department.
                Route::put(
                    '/departments/{departmentId}',
                    [DepartmentController::class, 'update']
                )->whereNumber('departmentId');

                Route::get('/settings', [AdminSettingsController::class, 'index']);
                Route::get('/settings/{key}', [AdminSettingsController::class, 'show'])
                    ->where('key', '[A-Za-z0-9_.-]+');
                Route::put('/settings/{key}', [AdminSettingsController::class, 'update'])
                    ->where('key', '[A-Za-z0-9_.-]+');

                Route::get('/feature-flags', [FeatureFlagController::class, 'index']);
                Route::get('/feature-flags/{key}', [FeatureFlagController::class, 'show'])
                    ->where('key', '[A-Za-z0-9_.-]+');
                Route::put('/feature-flags/{key}', [FeatureFlagController::class, 'update'])
                    ->where('key', '[A-Za-z0-9_.-]+');

                // Department management
                Route::get('/departments', [DepartmentController::class, 'adminIndex'])
                    ->name('departments.admin.index');
                // Activate or deactivate a department.
                Route::patch(
                    '/departments/{departmentId}/status',
                    [DepartmentController::class, 'updateStatus']
                )
                    ->whereNumber('departmentId')
                    ->name('departments.status.update');

                // Email domain policy management
                Route::get(
                    '/email-domain-policies',
                    [EmailDomainPolicyController::class, 'index']
                )->name('email-domain-policies.index');

                Route::post(
                    '/email-domain-policies',
                    [EmailDomainPolicyController::class, 'store']
                )->name('email-domain-policies.store');

            });
        });

    });

    Route::prefix('moderation')->group(function () {

        Route::middleware('auth:sanctum')->group(function () {
            Route::post('/content-reports', [ContentReportController::class, 'store']);
            Route::get('/reports', [ModerationQueueController::class, 'index'])
                ->middleware('permission:moderation.review');
            Route::get('/reports/{reportId}', [ModerationQueueController::class, 'show'])
                ->middleware('permission:moderation.review');
            Route::post('/actions', [ModerationActionController::class, 'store']);
            Route::post('/appeals', [ModerationAppealController::class, 'store']);
            Route::post('/appeals/{appealId}/decision', [ModerationAppealController::class, 'decide']);
        });
    });

    Route::get('/departments', [DepartmentController::class, 'index'])
        ->name('departments.index');

    // Notifications
    Route::prefix('notifications')
        ->middleware('auth:sanctum')
        ->group(function () {

            Route::get('/', [NotificationController::class, 'index']);
            Route::post('/read-all', [NotificationController::class, 'markAllAsRead']);
            Route::get('/preferences', [NotificationController::class, 'preferences']);
            Route::put('/preferences', [NotificationController::class, 'updatePreferences']);
        });
});
