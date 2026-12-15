<?php

namespace App\Events;

use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Foundation\Events\Dispatchable;

class ForumChanged implements ShouldBroadcastNow
{
    use Dispatchable;

    public function broadcastOn(): array
    {
        return [new PrivateChannel('forum')];
    }

    public function broadcastAs(): string
    {
        return 'forum.changed';
    }

    public function broadcastWith(): array
    {
        return [];
    }
}
