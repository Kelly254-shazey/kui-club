<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Skill extends Model
{
    protected $table = 'skills';

    protected $primaryKey = 'skill_id';

    public $timestamps = false;

    protected $fillable = [
        'skill_name',
        'skill_slug',
        'skill_category',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function projectIdeas(): BelongsToMany
    {
        return $this->belongsToMany(
            ProjectIdea::class,
            'idea_required_skills',
            'skill_id',
            'idea_id',
            'skill_id',
            'content_id'
        )->withPivot([
            'required_level',
            'is_mandatory',
        ]);
    }
}
