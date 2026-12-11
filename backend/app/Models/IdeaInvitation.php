<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class IdeaInvitation extends Model
{
    protected $table = 'idea_invitations';

    protected $primaryKey = 'invitation_id';

    public $timestamps = false;

    protected $fillable = [
        'idea_id',
        'invited_user_id',
        'invited_by',
        'invitation_message',
        'status',
        'invited_at',
        'responded_at',
    ];

    protected function casts(): array
    {
        return [
            'invited_at' => 'datetime',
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
        
    public function invitedUser(): BelongsTo
    {
        return $this->belongsTo(
            User::class,
            'invited_user_id',
            'user_id'
        );
    }

    public function inviter(): BelongsTo
    {
        return $this->belongsTo(
            User::class,
            'invited_by',
            'user_id'
        );
    }
}
