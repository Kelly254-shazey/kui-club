<?php

namespace App\Http\Controllers\Api\V1\Moderation;

use App\Http\Controllers\Controller;
use App\Http\Requests\Moderation\SubmitModerationAppealRequest;
use App\Http\Requests\Moderation\DecideModerationAppealRequest;
use App\Services\Moderation\ModerationAppealService;
use Illuminate\Database\QueryException;

class ModerationAppealController extends Controller
{
    public function __construct(
        private ModerationAppealService $appealService
    ) {}

    public function store(SubmitModerationAppealRequest $request)
    {
        try {
            $result = $this->appealService->submit(
                $request->user(),
                $request->validated()
            );

            return response()->json([
                'message' => 'Moderation appeal submitted successfully.',
                'data' => $result,
            ], 201);

        } catch (QueryException $e) {
            if (($e->errorInfo[0] ?? null) === '45000') {
                return response()->json([
                    'message' => $e->getMessage(),
                ], 422);
            }

            throw $e;
        }
    }

    public function decide(
        DecideModerationAppealRequest $request,
        int $appealId
    ) {
        try {
            $result = $this->appealService->decide(
                $request->user(),
                $appealId,
                $request->validated()
            );

            return response()->json([
                'message' => 'Moderation appeal decision recorded successfully.',
                'data' => $result,
            ]);

        } catch (QueryException $e) {
            if (($e->errorInfo[0] ?? null) === '45000') {
                return response()->json([
                    'message' => $e->getMessage(),
                ], 422);
            }

            throw $e;
        }
    }
}
