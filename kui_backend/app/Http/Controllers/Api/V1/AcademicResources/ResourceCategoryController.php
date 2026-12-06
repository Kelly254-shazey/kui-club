<?php

namespace App\Http\Controllers\Api\V1\AcademicResources;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use App\Models\ResourceCategory;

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

        return response()->json([
            'success' => true,
            'message' => 'Resource categories retrieved successfully.',
            'data' => $categories,
        ],200);
    }
}
