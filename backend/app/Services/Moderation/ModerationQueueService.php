<?php

namespace App\Services\Moderation;

use Illuminate\Support\Facades\DB;

class ModerationQueueService
{
    public function getQueue(?string $status = null, int $perPage = 15)
    {
        $query = DB::table('v_open_moderation_reports')
            ->orderBy('created_at')
            ->orderBy('content_report_id');

        if ($status !== null) {
            $query->where('status', $status);
        }

        return $query->paginate($perPage);
    }

    public function getReport(int $reportId): ?object
    {
        return DB::table('v_open_moderation_reports')
            ->where('content_report_id', $reportId)
            ->first();
    }

    public function getQueueAppeal(?string $status = null, int $perPage = 15)
    {
        $query = DB::table('v_pending_moderation_appeals')
            ->orderBy('created_at')
            ->orderBy('moderation_appeal_id');

        if ($status !== null) {
            $query->where('status', $status);
        }

        return $query->paginate($perPage);
    }

    public function getAppeal(int $appealId): ?object
    {
        return DB::table('v_pending_moderation_appeals')
            ->where('moderation_appeal_id', $appealId)
            ->first();
    }
}