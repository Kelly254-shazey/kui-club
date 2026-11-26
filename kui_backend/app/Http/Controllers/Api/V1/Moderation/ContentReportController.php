<?php

namespace App\Http\Controllers\Api\V1\Moderation;

use App\Http\Controllers\Controller;
use App\Http\Requests\Moderation\SubmitContentReportRequest;
use App\Services\Moderation\ModerationReportService;
use Illuminate\Database\QueryException;

class ContentReportController extends Controller
{
    public function __construct(
        private ModerationReportService $reportService
    ) {}

    public function store(SubmitContentReportRequest $request)
    {
        try {
            $result = $this->reportService->submitReport(
                $request->user(),
                $request->validated()
            );

            return response()->json([
                'message' => 'Content reported successfully.',
                'data' => $result,
            ], 201);

        } catch (QueryException $e) {
            return response()->json([
                'message' => $e->getCode() === '45000'
                    ? $e->getMessage()
                    : 'Unable to submit content report.',
            ], 422);
        }
    }
}