<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Services\Admin\AdminDashboardService;
use Illuminate\Http\Request;

class AdminDashboardController extends Controller
{
    public function __construct(
        private AdminDashboardService $dashboardService
    ) {}

    public function index(Request $request)
    {
        $user = $request->user();

        // Dashboard access requires an administrative permission.
        abort_unless(
            $user && $user->hasPermission('users.manage'),
            403,
            'You are not authorized to access the admin dashboard.'
        );

        return response()->json([
            'success' => true,
            'message' => 'Admin dashboard statistics retrieved successfully.',
            'data' => $this->dashboardService->getOverview(),
        ]);
    }
}
