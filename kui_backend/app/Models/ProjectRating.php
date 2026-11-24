<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProjectRating extends Model
{
    protected $table = 'project_ratings';

    protected $primaryKey = 'rating_id';

    protected $fillable = [
        'project_id',
        'rater_id',
        'score',
        'feedback',
        'rating_status',
    ];

    protected function casts(): array
    {
        return [
            'score' => 'integer',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class, 'project_id', 'content_id');
    }

    public function rater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'rater_id', 'user_id');
    }
}
