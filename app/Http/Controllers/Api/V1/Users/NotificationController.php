<?php

namespace App\Http\Controllers\Api\V1\Users;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $notifications = DB::table('notifications')
            ->where('user_id', $request->user()->user_id)
            ->whereNull('archived_at')
            ->orderByDesc('created_at')
            ->orderByDesc('notification_id')
            ->paginate(20, ['notification_id', 'notification_type', 'title', 'body', 'created_at', 'read_at']);

        $unreadCount = DB::table('notifications')->where('user_id', $request->user()->user_id)
            ->whereNull('archived_at')->whereNull('read_at')->count();

        return response()->json(['data' => $notifications, 'unread_count' => $unreadCount]);
    }

    public function read(Request $request, int $notificationId): JsonResponse
    {
        $query = DB::table('notifications')->where('user_id', $request->user()->user_id)
            ->where('notification_id', $notificationId)->whereNull('archived_at');
        if (! (clone $query)->exists()) {
            return response()->json(['message' => 'Notification not found.'], 404);
        }
        $query->whereNull('read_at')->update(['read_at' => now('UTC')]);

        return response()->json(['message' => 'Notification marked as read.']);
    }

    public function readAll(Request $request): JsonResponse
    {
        DB::table('notifications')->where('user_id', $request->user()->user_id)
            ->whereNull('archived_at')->whereNull('read_at')->update(['read_at' => now('UTC')]);

        return response()->json(['message' => 'Notifications marked as read.']);
    }
}
