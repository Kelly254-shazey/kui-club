<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use App\Models\AcademicResourceVersion;
use App\Models\ContentItem;
use App\Models\ResourceCategory;
use App\Models\CourseUnit;
use App\Models\AcademicTerm;


class AcademicResource extends Model
{
    protected $table = 'academic_resources';

    protected $primaryKey = 'content_id';

    public $incrementing = false;

    public $timestamps = false;

    protected $fillable = [
        'content_id',
        'category_id',
        'course_unit_id',
        'academic_term_id',
        'title',
        'description',
        'resource_type',
        'publication_year',
        'external_url',
        'sharing_policy',
        'copyright_note',
    ];

    protected function casts(): array
    {
        return [
            'publication_year' => 'integer',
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

    public function category(): BelongsTo
    {
        return $this->belongsTo(
            ResourceCategory::class,
            'category_id',
            'category_id'
        );
    }

    public function courseUnit(): BelongsTo
    {
        return $this->belongsTo(
            CourseUnit::class,
            'course_unit_id',
            'course_unit_id'
        );
    }

    public function academicTerm(): BelongsTo
    {
        return $this->belongsTo(
            AcademicTerm::class,
            'academic_term_id',
            'academic_term_id'
        );
    }

    public function versions(): HasMany
    {
        return $this->hasMany(
            AcademicResourceVersion::class,
            'content_id',
            'content_id'
        );
    }
}
