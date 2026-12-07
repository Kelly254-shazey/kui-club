<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ProjectIdea extends Model
{
    protected $table = 'project_ideas';

    protected $primaryKey = 'content_id';

    public $incrementing = false;

    public $timestamps = false;

    protected $fillable = [
        'content_id',
        'idea_title',
        'problem_statement',
        'proposed_solution',
        'description',
        'collaboration_status',
        'desired_team_size',
    ];

    protected function casts(): array
    {
        return [
            'desired_team_size' => 'integer',
        ];
    }

    public function contentItem(): BelongsTo
    {
        return $this->belongsTo(
            ContentItem::class,
            'content_id',
            'content_id'
        );
    }

    public function skills(): BelongsToMany
    {
        return $this->belongsToMany(
            Skill::class,
            'idea_required_skills',
            'idea_id',
            'skill_id',
            'content_id',
            'skill_id'
        )->withPivot([
            'required_level',
            'is_mandatory',
        ]);
    }

    public function technologies(): BelongsToMany
    {
        return $this->belongsToMany(
            Technology::class,
            'idea_technologies',
            'idea_id',
            'technology_id',
            'content_id',
            'technology_id'
        );
    }

    public function collaborationRequests(): HasMany
    {
        return $this->hasMany(
            CollaborationRequest::class,
            'idea_id',
            'content_id'
        );
    }

    public function invitations(): HasMany
    {
        return $this->hasMany(
            IdeaInvitation::class,
            'idea_id',
            'content_id'
        );
    }

    public function collaborators(): HasMany
    {
        return $this->hasMany(
            IdeaCollaborator::class,
            'idea_id',
            'content_id'
        );
    }
}
