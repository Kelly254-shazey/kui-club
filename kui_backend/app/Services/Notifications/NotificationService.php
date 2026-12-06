<?php

namespace App\Services\Notifications;

use Illuminate\Support\Facades\DB;

class NotificationService
{
    /**
     * Retrieve notifications belonging to a specific user.
     */
    public function getUserNotifications(
        int $userId,
        array $filters
    ): array {

        // Determine the requested page size.
        $perPage = (int) ($filters['per_page'] ?? 15);

        /* Start with notifications belonging to this user and 
        exclude archived notifications from inbox
        */
        $query = DB::table('notifications')
            ->where('user_id', $userId)
            ->whereNull('archived_at');

        // Optionally retrieve only unread notifications.
        if (($filters['unread'] ?? '0') === '1') {
            $query->whereNull('read_at');
        }

        // Retrieve notifications, newest first.
        $notifications = $query
            ->select([
                'notification_id',
                'notification_type',
                'title',
                'body',
                'action_url',
                'source_type',
                'source_id',
                'priority',
                'created_at',
                'read_at',
            ])
            ->orderByDesc('created_at')
            ->orderByDesc('notification_id')
            ->paginate($perPage);

        // Count all unread notifications for the user.
        $unreadCount = DB::table('notifications')
            ->where('user_id', $userId)
            ->whereNull('read_at')
            ->whereNull('archived_at')
            ->count();

        // Return the notification records and pagination metadata.
        return [
            'notifications' => $notifications->items(),

            'pagination' => [
                'current_page' => $notifications->currentPage(),
                'last_page' => $notifications->lastPage(),
                'per_page' => $notifications->perPage(),
                'total' => $notifications->total(),
            ],

            'unread_count' => $unreadCount,
        ];
    }

    /*
    Mark a notification as read for owner 
    by calling  stored procedure to ensure that
    users can only mark their own notifications as read.
    */
    public function markAsRead(int $notificationId, int $userId): bool
    {
        $result = DB::select(
            'CALL sp_mark_notification_read(?, ?)',
            [$notificationId, $userId]
        );

        return isset($result[0]) && (int) $result[0]->rows_updated > 0;
    }

    /*
    Mark all unread notifications as read for a specific user and 
    exclude archived notifications
    */
    public function markAllAsRead(int $userId): int
    {
        return DB::table('notifications')
            ->where('user_id', $userId)
            ->whereNull('read_at')
            ->whereNull('archived_at')
            ->update([
                'read_at' => now(),
            ]);
    }

    
    //Retrieve notification preferences explicitly configured by a user.
   
    public function getUserPreferences(int $userId): array
    {
        return DB::table('notification_preferences')
            ->where('user_id', $userId)
            ->select([
                'notification_preference_id',
                'notification_type',
                'channel',
                'is_enabled',
                'updated_at',
            ])
            ->orderBy('notification_type')
            ->orderBy('channel')
            ->get()
            ->toArray();

    }


/*
  Create or update explicitly submitted notification preferences.
  Existing preferences are updated. New preferences are inserted.
 */
    public function updateUserPreferences(
        int $userId,
        array $preferences
    ): void {
        $timestamp = now();

        // Prepare each preference with the authenticated user's ID.
        $records = array_map(
            function (array $preference) use ($userId, $timestamp) {
                return [
                    'user_id' => $userId,
                    'notification_type' => $preference['notification_type'],
                    'channel' => $preference['channel'],
                    'is_enabled' => (bool) $preference['is_enabled'],
                    'updated_at' => $timestamp,
                ];
            },
            $preferences
        );

        // Insert new records or update existing preference values.
        DB::table('notification_preferences')->upsert(
            $records,
            ['user_id', 'notification_type', 'channel'],
            ['is_enabled', 'updated_at']
        );
    }

}

