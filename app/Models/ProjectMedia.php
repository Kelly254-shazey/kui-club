<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProjectMedia extends Model
{
    protected $table = 'project_media';

    protected $primaryKey = 'project_media_id';

    public $timestamps = false;

    protected $fillable = [
        'project_id',
        'attachment_id',
        'caption',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'sort_order' => 'integer',
            'created_at' => 'datetime',
        ];
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class, 'project_id', 'content_id');
    }

    public function attachment(): BelongsTo
    {
        return $this->belongsTo(ContentAttachment::class, 'attachment_id', 'attachment_id');
    }
}
