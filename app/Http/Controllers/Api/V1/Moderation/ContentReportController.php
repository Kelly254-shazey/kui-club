<?php

namespace App\Http\Controllers\Api\V1\Moderation;

use App\Http\Controllers\Controller;
use App\Http\Requests\Moderation\SubmitContentReportRequest;
use App\Services\Moderation\ModerationReportService;
use App\Support\ApiResponse;

class ContentReportController extends Controller
{
    public function __construct(
        private ModerationReportService $reportService
    ) {}

    public function store(SubmitContentReportRequest $request)
    {
        $result = $this->reportService->submitReport(
            $request->user(),
            $request->validated()
        );

        return ApiResponse::success($result, 'Content reported successfully.', 201);
    }
}
