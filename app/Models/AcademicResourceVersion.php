<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;


class AcademicResourceVersion extends Model
{
    protected $table = 'academic_resource_versions';

    protected $primaryKey = 'resource_version_id';

    public $timestamps = false;

    protected $fillable = [
        'content_id',
        'version_no',
        'attachment_id',
        'external_url',
        'change_summary',
        'uploaded_by',
    ];

    protected function casts(): array
    {
        return [
            'version_no' => 'integer',
            'created_at' => 'datetime',
        ];
    }

    public function academicResource(): BelongsTo
    {
        return $this->belongsTo(
            AcademicResource::class,
            'content_id',
            'content_id'
        );
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(
            User::class,
            'uploaded_by',
            'user_id'
        );
    }

    public function attachment(): BelongsTo
    {
        return $this->belongsTo(
            ContentAttachment::class,
            'attachment_id',
            'attachment_id'
        );
    }
}
