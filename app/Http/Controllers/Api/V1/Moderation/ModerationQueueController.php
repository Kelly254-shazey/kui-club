<?php

namespace App\Http\Controllers\Api\V1\Moderation;

use App\Http\Controllers\Controller;
use App\Http\Requests\Moderation\ModerationQueueRequest;
use App\Services\Moderation\ModerationQueueService;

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

        return response()->json([
            'message' => 'Moderation queue retrieved successfully.',
            'data' => $reports,
        ]);
    }

    public function show(int $reportId)
    {
        $report = $this->queueService->getReport($reportId);

        if (!$report) {
            return response()->json([
                'message' => 'Open moderation report not found.',
            ], 404);
        }

        return response()->json([
            'message' => 'Moderation report retrieved successfully.',
            'data' => $report,
        ]);
    }
}