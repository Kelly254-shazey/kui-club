<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Services\Auth\LoginService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class LoginController extends Controller
{
    // Handle student login requests.
    public function store(
        LoginRequest $request,
        LoginService $loginService
    ): JsonResponse {
        // Validate the incoming credentials.
        $validated = $request->validated();

        // Delegate authentication to the service.
        $result = $loginService->login(
            $validated,
            $request->ip(),
            $request->userAgent()
        );

        $status = $result['status'];
        $message = $result['body']['message'] ?? 'The login request could not be completed.';

        if ($status < 200 || $status >= 300) {
            return ApiResponse::error($message, $status);
        }

        return ApiResponse::success(
            $result['body']['data'] ?? null,
            $message,
            $status,
        );
    }
}
