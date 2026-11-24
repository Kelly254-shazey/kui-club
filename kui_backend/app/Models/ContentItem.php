<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class ContentItem extends Model
{
    //use SoftDeletes;

    protected $table = 'content_items';

    protected $primaryKey = 'content_id';

    const DELETED_AT = 'deleted_at';

    protected $fillable = [
        'owner_id',
        'content_type',
        'lifecycle_status',
        'visibility',
        'title_search',
        'published_at',
    ];

    protected function casts(): array
    {
        return [
            'published_at' => 'datetime',
        ];
    }

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id', 'user_id');
    }

    public function academicResource(): HasOne
    {
        return $this->hasOne(
            AcademicResource::class,
            'content_id',
            'content_id'
        );
    }

    public function project(): HasOne
    {
        return $this->hasOne(
            Project::class,
            'content_id',
            'content_id'
        );
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(ContentAttachment::class, 'content_id', 'content_id');
    }

    public function projectIdea(): HasOne
    {
        return $this->hasOne(
            ProjectIdea::class,
            'content_id',
            'content_id'
        );
    }
}
