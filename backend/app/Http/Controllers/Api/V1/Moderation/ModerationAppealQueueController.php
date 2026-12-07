<?php

namespace App\Http\Controllers\Api\V1\Moderation;

use App\Http\Controllers\Controller;
use App\Http\Requests\Moderation\ModerationAppealQueueRequest;
use App\Services\Moderation\ModerationQueueService;
use App\Support\ApiResponse;

class ModerationAppealQueueController extends Controller
{
    public function __construct(
        private ModerationQueueService $queueService
    ) {}

    public function index(ModerationAppealQueueRequest $request)
    {
        $validated = $request->validated();

        $appeals = $this->queueService->getQueueAppeal(
            $validated['status'] ?? null,
            $validated['per_page'] ?? 15
        );

        return ApiResponse::paginatedPaginator($appeals, 'Pending moderation appeals retrieved successfully.');
    }

    public function show(
        ModerationAppealQueueRequest $request,
        int $appealId
    ) {
        $appeal = $this->queueService->getAppeal($appealId);

        if (! $appeal) {
            return ApiResponse::error('Pending moderation appeal not found.', 404);
        }

        return ApiResponse::success($appeal, 'Moderation appeal retrieved successfully.');
    }
}
