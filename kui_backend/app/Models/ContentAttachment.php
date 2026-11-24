<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ContentAttachment extends Model
{
    protected $table = 'content_attachments';

    protected $primaryKey = 'attachment_id';

    public $timestamps = false;

    protected $fillable = [
        'content_id',
        'uploaded_by',
        'storage_provider',
        'storage_key',
        'original_filename',
        'mime_type',
        'file_extension',
        'byte_size',
        'checksum_sha256',
        'media_role',
        'scan_status',
        'storage_status',
        'is_primary',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'byte_size' => 'integer',
            'is_primary' => 'boolean',
            'sort_order' => 'integer',
            'uploaded_at' => 'datetime',
            'scanned_at' => 'datetime',
            'deleted_at' => 'datetime',
        ];
    }

    public function versions(): HasMany
    {
        return $this->hasMany(
            AcademicResourceVersion::class,
            'attachment_id',
            'attachment_id'
        );
    }

    public function contentItem(): BelongsTo
    {
        return $this->belongsTo(ContentItem::class, 'content_id', 'content_id');
    }
}
