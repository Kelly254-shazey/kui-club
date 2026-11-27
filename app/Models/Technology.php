<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Technology extends Model
{
    protected $table = 'technologies';

    protected $primaryKey = 'technology_id';

    public $timestamps = false;

    protected $fillable = [
        'technology_name',
        'technology_slug',
        'technology_category',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function projects(): BelongsToMany
    {
        return $this->belongsToMany(
            Project::class,
            'project_technologies',
            'technology_id',
            'project_id',
            'technology_id',
            'content_id'
        )->withPivot('proficiency_note');
    }
}
