<?php

namespace App\Http\Controllers\Api\V1\AcademicResources;

use App\Http\Controllers\Controller;
use App\Models\ResourceCategory;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class ResourceCategoryController extends Controller
{
    public function index(): JsonResponse
    {
        $categories = ResourceCategory::query()
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('category_name')
            ->get([
                'category_id',
                'category_key',
                'category_name',
                'description',
            ]);

        return ApiResponse::success(
            $categories,
            'Resource categories retrieved successfully.',
        );
    }
}
