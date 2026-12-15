<?php

use App\Models\User;
use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('forum', fn (User $user): bool => $user->account_status === 'active' && $user->email_verified_at !== null, ['guards' => ['sanctum']]);
