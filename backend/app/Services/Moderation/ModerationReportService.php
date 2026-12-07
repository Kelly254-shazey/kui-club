<?php

namespace App\Services\Moderation;

use App\Models\User;
use Illuminate\Support\Facades\DB;

class ModerationReportService
{
    public function submitReport(User $user, array $data): array
    {
        $result = DB::select(
            'CALL sp_submit_content_report(?, ?, ?, ?)',
            [
                $data['content_id'],
                $user->user_id,
                $data['reason_code'],
                $data['details'] ?? null,
            ]
        );

        return (array) $result[0];
    }
}