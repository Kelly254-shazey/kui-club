<?php

namespace App\Http\Controllers\Api\V1\Notifications;

use App\Http\Controllers\Controller;
use App\Http\Requests\Notifications\MarkNotificationReadRequest;
use App\Http\Requests\Notifications\NotificationIndexRequest;
use App\Http\Requests\Notifications\UpdateNotificationPreferencesRequest;
use App\Services\Notifications\NotificationService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class NotificationController extends Controller
{
    // Retrieve notifications for the authenticated student.
    public function index(
        NotificationIndexRequest $request,
        NotificationService $notificationService
    ): JsonResponse {

        // Get the authenticated user's database ID.
        $userId = (int) $request->user()->user_id;

        // Retrieve validated query parameters.
        $filters = $request->validated();

        // Delegate notification retrieval to the service.
        $result = $notificationService->getUserNotifications(
            $userId,
            $filters
        );

        return ApiResponse::paginated(
            [
                'notifications' => $result['notifications'],
                'unread_count' => $result['unread_count'],
            ],
            $result['pagination'],
            'Notifications retrieved successfully.'
        );
    }

    // Mark a notification as read.
    public function markAsRead(
        int $id,
        MarkNotificationReadRequest $request,
        NotificationService $notificationService
    ): JsonResponse {
        $userId = (int) $request->user()->user_id;

        $updated = $notificationService->markAsRead($id, $userId);

        if (! $updated) {
            return ApiResponse::error('Notification not found or already unavailable.', 404);
        }

        return response()->json([
            'success' => true,
            'message' => 'Notification marked as read successfully.',
            'data' => null,
        ], 200);
    }

    // Mark all unread notifications as read.
    public function markAllAsRead(
        MarkNotificationReadRequest $request,
        NotificationService $notificationService
    ): JsonResponse {
        $userId = (int) $request->user()->user_id;

        $updatedCount = $notificationService->markAllAsRead($userId);

        return response()->json([
            'success' => true,
            'message' => 'All notifications marked as read successfully.',
            'data' => [
                'updated_count' => $updatedCount,
            ],
        ], 200);
    }

    // Retrieve explicitly configured notification preferences.
    public function preferences(
        NotificationService $notificationService,
        MarkNotificationReadRequest $request
    ): JsonResponse {
        $userId = (int) $request->user()->user_id;

        $preferences = $notificationService->getUserPreferences($userId);

        return response()->json([
            'success' => true,
            'message' => 'Notification preferences retrieved successfully.',
            'data' => [
                'preferences' => $preferences,
            ],
        ], 200);
    }

    // Create or update the authenticated user's notification preferences.

    public function updatePreferences(
        UpdateNotificationPreferencesRequest $request,
        NotificationService $notificationService
    ): JsonResponse {
        $userId = (int) $request->user()->user_id;

        // Retrieve only validated preference data.
        $preferences = $request->validated()['preferences'];

        $notificationService->updateUserPreferences(
            $userId,
            $preferences
        );

        return response()->json([
            'success' => true,
            'message' => 'Notification preferences updated successfully.',
            'data' => [
                'preferences_saved' => count($preferences),
            ],
        ], 200);
    }
}
