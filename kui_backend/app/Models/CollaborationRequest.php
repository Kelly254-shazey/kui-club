<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CollaborationRequest extends Model
{
    protected $table = 'collaboration_requests';

    protected $primaryKey = 'collaboration_request_id';

    public $timestamps = false;

    protected $fillable = [
        'idea_id',
        'requester_id',
        'request_message',
        'status',
        'reviewed_by',
        'requested_at',
        'responded_at',
    ];

    protected function casts(): array
    {
        return [
            'requested_at' => 'datetime',
            'responded_at' => 'datetime',
        ];
    }

    public function idea(): BelongsTo
    {
        return $this->belongsTo(
            ProjectIdea::class,
            'idea_id',
            'content_id'
        );
    }

    public function requester(): BelongsTo
    {
        return $this->belongsTo(
            User::class,
            'requester_id',
            'user_id'
        );
    }

    public function reviewer(): BelongsTo
    {
        return $this->belongsTo(
            User::class,
            'reviewed_by',
            'user_id'
        );
    }
}
