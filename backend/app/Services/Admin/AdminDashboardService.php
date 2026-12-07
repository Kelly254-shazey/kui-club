<?php

namespace App\Services\Admin;

use Illuminate\Support\Facades\DB;

class AdminDashboardService
{
    public function getOverview(): array
    {
        $kpis = DB::table('v_admin_platform_kpis')->first();

        if (! $kpis) {
            throw new \RuntimeException(
                'Unable to retrieve admin dashboard statistics.'
            );
        }

        return [
            'active_users' => (int) $kpis->active_users,
            'active_memberships' => (int) $kpis->active_memberships,
            'content_pending_review' => (int) $kpis->content_pending_review,
            'open_reports' => (int) $kpis->open_reports,
            'open_appeals' => (int) $kpis->open_appeals,
            'upcoming_events' => (int) $kpis->upcoming_events,
            'pending_payments' => (int) $kpis->pending_payments,
            'failed_notification_deliveries' => (int) $kpis->failed_notification_deliveries,
        ];
    }
}
