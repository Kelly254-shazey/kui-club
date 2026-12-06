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


    /*
     Retrieve all departments for administrative review.
     Includes both active and inactive departments so administrators
     can review their current activation status.
    */
    public function getAllDepartments(): array
    {
        return DB::table('departments')
            ->orderBy('department_name')
            ->get([
                'department_id',
                'department_code',
                'department_name',
                'is_active',
            ])
            ->toArray();
    }


    /*
    Update the activation status of a department.
    Returns true when the update is successful.
    Returns false when the department does not exist.
    */
    public function updateDepartmentStatus(
        int $departmentId,
        bool $isActive
    ): bool {
        // Check whether the department exists before attempting the update.
        $departmentExists = DB::table('departments')
            ->where('department_id', $departmentId)
            ->exists();

        if (!$departmentExists) {
            return false;
        }

        // Update the department's activation status.
        DB::table('departments')
            ->where('department_id', $departmentId)
            ->update([
                'is_active' => $isActive,
            ]);

        return true;
    }
}
