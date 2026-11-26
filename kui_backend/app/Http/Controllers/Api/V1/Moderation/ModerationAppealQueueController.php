<?php

namespace App\Http\Controllers\Api\V1\Moderation;

use App\Http\Controllers\Controller;
use App\Http\Requests\Moderation\ModerationAppealQueueRequest;
use App\Services\Moderation\ModerationQueueService;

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

        return response()->json([
            'message' => 'Pending moderation appeals retrieved successfully.',
            'data' => $appeals,
        ]);
    }

    public function show(
        ModerationAppealQueueRequest $request,
        int $appealId
    ) {
        $appeal = $this->queueService->getAppeal($appealId);

        if (!$appeal) {
            return response()->json([
                'message' => 'Pending moderation appeal not found.',
            ], 404);
        }

        return response()->json([
            'message' => 'Moderation appeal retrieved successfully.',
            'data' => $appeal,
        ]);
    }
}