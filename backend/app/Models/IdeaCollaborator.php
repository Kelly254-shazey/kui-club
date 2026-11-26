<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class IdeaCollaborator extends Model
{
    protected $table = 'idea_collaborators';

    protected $primaryKey = 'idea_collaborator_id';

    public $timestamps = false;

    protected $fillable = [
        'idea_id',
        'user_id',
        'source_request_id',
        'source_invitation_id',
        'collaborator_role',
        'status',
        'joined_at',
        'left_at',
    ];

    protected function casts(): array
    {
        return [
            'joined_at' => 'datetime',
            'left_at' => 'datetime',
        ];
    }
    
    //
    public function idea(): BelongsTo
    {
        return $this->belongsTo(
            ProjectIdea::class,
            'idea_id',
            'content_id'
        );
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(
            User::class,
            'user_id',
            'user_id'
        );
    }

    public function sourceRequest(): BelongsTo
    {
        return $this->belongsTo(
            CollaborationRequest::class,
            'source_request_id',
            'collaboration_request_id'
        );
    }

    public function sourceInvitation(): BelongsTo
    {
        return $this->belongsTo(
            IdeaInvitation::class,
            'source_invitation_id',
            'invitation_id'
        );
    }
}
