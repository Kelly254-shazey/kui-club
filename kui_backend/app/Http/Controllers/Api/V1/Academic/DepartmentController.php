<?php

namespace App\Http\Controllers\Api\V1\Academic;

use App\Http\Controllers\Controller;
use App\Services\Academic\DepartmentService;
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
}
