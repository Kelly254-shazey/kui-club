<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;

class DatabaseActorContext
{
    public function set(User $user): void
    {
        DB::statement(
            'SET @kui_actor_user_id = ?, @kui_request_id = ?, @kui_client_ip = ?',
            [
                $user->user_id,
                request()->header('X-Request-ID'),
                request()->ip(),
            ]
        );
    }

    public function clear(): void
    {
        DB::statement(
            'SET @kui_actor_user_id = NULL,
                 @kui_request_id = NULL,
                 @kui_client_ip = NULL,
                 @kui_content_state_change = NULL'
        );
    }
}
