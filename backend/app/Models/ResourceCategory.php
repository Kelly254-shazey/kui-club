<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ResourceCategory extends Model
{
    protected $table = 'resource_categories';

    protected $primaryKey = 'category_id';

    public $timestamps = false;

    protected $fillable = [
        'category_key',
        'category_name',
        'description',
        'is_active',
        'sort_order',
    ];

    public function resources(): HasMany
    {
        return $this->hasMany(
            AcademicResource::class,
            'category_id',
            'category_id'
        );
    }

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'sort_order' => 'integer',
        ];
    }
}
