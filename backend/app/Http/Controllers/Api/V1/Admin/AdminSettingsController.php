<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\UpdateSettingRequest;
use App\Services\Admin\AdminSettingsService;
use Illuminate\Http\JsonResponse;

class AdminSettingsController extends Controller
{
    public function __construct(
        private AdminSettingsService $settingsService
    ) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'success' => true,
            'message' => 'Platform settings retrieved successfully.',
            'data' => $this->settingsService->list(),
        ]);
    }

    public function show(string $key): JsonResponse
    {
        $setting = $this->settingsService->find($key);

        abort_unless($setting, 404, 'Platform setting not found.');

        return response()->json([
            'success' => true,
            'message' => 'Platform setting retrieved successfully.',
            'data' => $setting,
        ]);
    }

    public function update(UpdateSettingRequest $request, string $key): JsonResponse
    {
        $setting = $this->settingsService->update(
            $key,
            $request->validated()['setting_value'],
            $request->user()
        );

        abort_unless($setting, 404, 'Platform setting not found.');

        return response()->json([
            'success' => true,
            'message' => 'Platform setting updated successfully.',
            'data' => $setting,
        ]);
    }
}
