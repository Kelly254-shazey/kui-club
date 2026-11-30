<?php

namespace App\Services;

use App\Events\ForumChanged;
use Illuminate\Support\Facades\Log;
use Throwable;

class ForumBroadcast
{
    public function changed(): void
    {
        if (config('broadcasting.default') === 'null') {
            return;
        }

        try {
            event(new ForumChanged);
        } catch (Throwable $exception) {
            Log::warning('Forum update broadcast failed.', ['exception_class' => $exception::class]);
        }
    }
}
