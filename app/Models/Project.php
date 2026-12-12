<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Project extends Model
{
    protected $table = 'projects';

    protected $primaryKey = 'content_id';

    public $incrementing = false;

    public $timestamps = false;

    protected $fillable = [
        'content_id',
        'project_title',
        'short_description',
        'full_description',
        'source_code_url',
        'demonstration_url',
        'collaboration_open',
        'seeking_testers',
        'project_status',
        'completed_at',
    ];

    protected function casts(): array
    {
        return [
            'collaboration_open' => 'boolean',
            'seeking_testers' => 'boolean',
            'completed_at' => 'datetime',
        ];
    }

    // The parent content record
    public function contentItem(): BelongsTo
    {
        return $this->belongsTo(ContentItem::class, 'content_id', 'content_id');
    }

    // Technologies used by this project
    public function technologies(): BelongsToMany
    {
        return $this->belongsToMany(
            Technology::class,
            'project_technologies',
            'project_id',
            'technology_id',
            'content_id',
            'technology_id'
        )->withPivot('proficiency_note');
    }

    // Images, videos and other project media
    public function media(): HasMany
    {
        return $this->hasMany(ProjectMedia::class, 'project_id', 'content_id');
    }

    // Project comments
    public function comments(): HasMany
    {
        return $this->hasMany(ProjectComment::class, 'project_id', 'content_id');
    }

    // Project ratings
    public function ratings(): HasMany
    {
        return $this->hasMany(ProjectRating::class, 'project_id', 'content_id');
    }
}
