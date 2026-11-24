<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CourseUnit extends Model
{
    protected $table = 'course_units';

    protected $primaryKey = 'course_unit_id';

    protected $fillable = [
        'department_id',
        'course_code',
        'unit_name',
        'academic_level',
        'description',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }
}
