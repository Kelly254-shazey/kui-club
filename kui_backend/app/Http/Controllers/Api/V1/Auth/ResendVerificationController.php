<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ResendVerificationRequest;
use App\Services\Auth\ResendVerificationService;
use Illuminate\Http\JsonResponse;

class ResendVerificationController extends Controller
{
    /**
     * Resend an email verification link.
     */
    public function store(
        ResendVerificationRequest $request,
        ResendVerificationService $service
    ): JsonResponse {

        $service->resend(
            $request->validated()['email'],
            $request->ip()
        );

        return response()->json([
            'success' => true,
            'message' => 'If the account is eligible, a verification email will be sent.',
            'data' => null,
        ], 200);
    }
}