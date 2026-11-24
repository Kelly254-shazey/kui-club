<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use App\Models\User;

class EventService
{
    public function registerForEvent(User $user, int $eventId): array
    {
        $result = DB::select(
            'CALL sp_register_for_event(?, ?)',
            [
                $eventId,
                $user->user_id,
            ]
        );

        return [
            'event_registration_id' => $result[0]->event_registration_id,
            'registration_status' => $result[0]->registration_status,
        ];
    }
}