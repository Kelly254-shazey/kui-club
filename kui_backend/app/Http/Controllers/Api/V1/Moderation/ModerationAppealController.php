<?php

namespace App\Http\Controllers\Api\V1\Moderation;

use App\Http\Controllers\Controller;
use App\Http\Requests\Moderation\DecideModerationAppealRequest;
use App\Http\Requests\Moderation\SubmitModerationAppealRequest;
use App\Services\Moderation\ModerationAppealService;

class ModerationAppealController extends Controller
{
    public function __construct(
        private ModerationAppealService $appealService
    ) {}

    public function store(SubmitModerationAppealRequest $request)
    {
        $result = $this->appealService->submit(
            $request->user(),
            $request->validated()
        );

        return response()->json([
            'message' => 'Moderation appeal submitted successfully.',
            'data' => $result,
        ], 201);
    }

    public function decide(
        DecideModerationAppealRequest $request,
        int $appealId
    ) {
        $result = $this->appealService->decide(
            $request->user(),
            $appealId,
            $request->validated()
        );

        return response()->json([
            'message' => 'Moderation appeal decision recorded successfully.',
            'data' => $result,
        ]);
    }
}
