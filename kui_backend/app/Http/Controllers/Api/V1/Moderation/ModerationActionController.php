<?php

namespace App\Http\Controllers\Api\V1\Moderation;

use App\Http\Controllers\Controller;
use App\Http\Requests\Moderation\ModerateContentRequest;
use App\Services\Moderation\ModerationActionService;
use Illuminate\Database\QueryException;

class ModerationActionController extends Controller
{
    public function __construct(
        private ModerationActionService $actionService
    ) {}

    public function store(ModerateContentRequest $request)
    {
        try {
            $result = $this->actionService->moderate(
                $request->user(),
                $request->validated()
            );

            return response()->json([
                'message' => 'Moderation action completed successfully.',
                'data' => $result,
            ]);
        } catch (QueryException $e) {
            $sqlState = $e->errorInfo[0] ?? null;

            if ($sqlState === '45000') {
                return response()->json([
                    'message' => $e->getMessage(),
                ], 422);
            }

            throw $e;
        }
    }
}