<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Services\Auth\LoginService;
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
    
        // Return the service result.
        return response()->json(
            $result['body'],
            $result['status']
        );
    }
}
