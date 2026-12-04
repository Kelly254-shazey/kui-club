<?php

namespace App\Services\Academic;

use Illuminate\Support\Facades\DB;

class DepartmentService
{
    /**
     * Retrieve all active departments.
     */
    public function getActiveDepartments(): array
    {
        return DB::table('departments')
            ->where('is_active', 1)
            ->orderBy('department_name')
            ->get([
                'department_id',
                'department_code',
                'department_name',
            ])
            ->toArray();
    }
}
