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



    // Create a new department.
    public function create(array $validated): array
    {
        $departmentId = DB::table('departments')->insertGetId([
            'department_code' => $validated['department_code'],
            'department_name' => $validated['department_name'],
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ], 'department_id');

        return (array) DB::table('departments')
            ->where('department_id', $departmentId)
            ->first();
    }

    /**
     * Update an existing department.
     */
    public function update(
        int $departmentId,
        array $validated
    ): array {
        $department = DB::table('departments')
            ->where('department_id', $departmentId)
            ->first();

        if (! $department) {
            abort(404, 'Department not found.');
        }

        DB::table('departments')
            ->where('department_id', $departmentId)
            ->update([
                'department_code' => $validated['department_code'],
                'department_name' => $validated['department_name'],
                'updated_at' => now(),
            ]);

        return (array) DB::table('departments')
            ->where('department_id', $departmentId)
            ->first();
    }

}
