<?php

namespace App\Services\Moderation;

use App\Models\User;
use Illuminate\Support\Facades\DB;

class ModerationActionService
{
    public function moderate(User $user, array $data): array
    {
        $result = DB::select(
            'CALL sp_moderate_content(?, ?, ?, ?, ?)',
            [
                $data['content_id'],
                $data['report_id'] ?? null,
                $user->user_id,
                $data['action'],
                $data['notes'] ?? null,
            ]
        );

        return (array) $result[0];
    }
}