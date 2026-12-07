<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateFeatureFlagRequest;
use App\Services\Admin\FeatureFlagService;
use Illuminate\Http\JsonResponse;

class FeatureFlagController extends Controller
{
    public function __construct(
        private FeatureFlagService $featureFlagService
    ) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Feature flags retrieved successfully.',
            'data' => $this->featureFlagService->list(),
        ]);
    }

    public function show(string $key): JsonResponse
    {
        $flag = $this->featureFlagService->find($key);

        abort_unless($flag, 404, 'Feature flag not found.');

        return response()->json([
            'success' => true,
            'message' => 'Feature flag retrieved successfully.',
            'data' => $flag,
        ]);
    }

    public function update(UpdateFeatureFlagRequest $request, string $key): JsonResponse
    {
        $flag = $this->featureFlagService->update(
            $key,
            $request->validated(),
            $request->user()
        );

        abort_unless($flag, 404, 'Feature flag not found.');

        return response()->json([
            'success' => true,
            'message' => 'Feature flag updated successfully.',
            'data' => $flag,
        ]);
    }
}
