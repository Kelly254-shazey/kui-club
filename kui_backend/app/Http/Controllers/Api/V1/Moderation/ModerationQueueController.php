<?php

namespace App\Http\Controllers\Api\V1\Moderation;

use App\Http\Controllers\Controller;
use App\Http\Requests\Moderation\ModerationQueueRequest;
use App\Services\Moderation\ModerationQueueService;
use App\Support\ApiResponse;

class ModerationQueueController extends Controller
{
    public function __construct(
        private ModerationQueueService $queueService
    ) {}

    public function index(ModerationQueueRequest $request)
    {
        $validated = $request->validated();

        $reports = $this->queueService->getQueue(
            $validated['status'] ?? null,
            $validated['per_page'] ?? 15
        );

        return ApiResponse::paginatedPaginator($reports, 'Moderation queue retrieved successfully.');
    }

    public function show(int $reportId)
    {
        $report = $this->queueService->getReport($reportId);

        if (! $report) {
            return ApiResponse::error('Open moderation report not found.', 404);
        }

        return ApiResponse::success($report, 'Moderation report retrieved successfully.');
    }
}
