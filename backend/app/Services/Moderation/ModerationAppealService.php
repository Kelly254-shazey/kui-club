<?php

namespace App\Services\Moderation;

use App\Models\User;
use Illuminate\Support\Facades\DB;

class ModerationAppealService
{
    public function submit(User $user, array $data): array
    {
        $result = DB::select(
            'CALL sp_open_moderation_appeal(?, ?, ?)',
            [
                $data['report_id'],
                $user->user_id,
                $data['reason'],
            ]
        );

        return (array) $result[0];
    }

    public function decide(
        User $user,
        int $appealId,
        array $data
    ): array {
        $result = DB::select(
            'CALL sp_decide_moderation_appeal(?, ?, ?, ?)',
            [
                $appealId,
                $user->user_id,
                $data['decision'],
                $data['decision_note'] ?? null,
            ]
        );

        return (array) $result[0];
    }
}