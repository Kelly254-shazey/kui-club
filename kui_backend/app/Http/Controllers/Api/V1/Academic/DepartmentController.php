<?php

namespace App\Http\Controllers\Api\V1\Academic;

use App\Http\Controllers\Controller;
use App\Services\Academic\DepartmentService;
use App\Http\Requests\Academic\UpdateDepartmentStatusRequest;
use App\Http\Requests\Admin\StoreDepartmentRequest;
use App\Http\Requests\Admin\UpdateDepartmentRequest;

use Illuminate\Http\JsonResponse;

class DepartmentController extends Controller
{
    /**
     * Return the list of active departments.
     */
    public function index(
        DepartmentService $departmentService
    ): JsonResponse {
        $departments = $departmentService->getActiveDepartments();

        return response()->json([
            'success' => true,
            'message' => 'Departments retrieved successfully.',
            'data' => $departments,
        ], 200);
    }


    /*
    Retrieve all departments for administrative management.
    Unlike the public index endpoint, this includes inactive departments.
    */
    public function adminIndex(
        DepartmentService $departmentService
    ): JsonResponse {
        $departments = $departmentService->getAllDepartments();

        return response()->json([
            'success' => true,
            'message' => 'Departments retrieved successfully.',
            'data' => $departments,
        ], 200);
    }



    //Activate or deactivate a department.
    public function updateStatus(
        UpdateDepartmentStatusRequest $request,
        int $departmentId,
        DepartmentService $departmentService
    ): JsonResponse {
        // Retrieve the validated activation status.
        $isActive = $request->validated()['is_active'];

        // Update the department status.
        $updated = $departmentService->updateDepartmentStatus(
            $departmentId,
            $isActive
        );

        // Return a 404 response when the department does not exist.
        if (!$updated) {
            return response()->json([
                'success' => false,
                'message' => 'Department not found.',
                'data' => null,
            ], 404);
        }

        return response()->json([
            'success' => true,
            'message' => $isActive
                ? 'Department activated successfully.'
                : 'Department deactivated successfully.',
            'data' => [
                'department_id' => $departmentId,
                'is_active' => $isActive,
            ],
        ], 200);
    }


    //Create a department.
    public function store(
        StoreDepartmentRequest $request,
        DepartmentService $departmentService
    ) {
        $department = $departmentService->create(
            $request->validated()
        );

        return response()->json([
            'success' => true,
            'message' => 'Department created successfully.',
            'data' => $department,
        ], 201);
    }

    
    //Update an existing department.
    public function update(
        UpdateDepartmentRequest $request,
        DepartmentService $departmentService,
        int $departmentId
    ) {
        $department = $departmentService->update(
            $departmentId,
            $request->validated()
        );

        return response()->json([
            'success' => true,
            'message' => 'Department updated successfully.',
            'data' => $department,
        ], 200);
    }


}
