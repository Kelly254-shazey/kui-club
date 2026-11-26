<?php

namespace App\Http\Controllers\Api\V1\Moderation;

use App\Http\Controllers\Controller;
use App\Http\Requests\Moderation\ModerateContentRequest;
use App\Services\Moderation\ModerationActionService;

class ModerationActionController extends Controller
{
    public function __construct(
        private ModerationActionService $actionService
    ) {}

    public function store(ModerateContentRequest $request)
    {
        $result = $this->actionService->moderate(
            $request->user(),
            $request->validated()
        );

        return response()->json([
            'message' => 'Moderation action completed successfully.',
            'data' => $result,
        ]);
    }
}
