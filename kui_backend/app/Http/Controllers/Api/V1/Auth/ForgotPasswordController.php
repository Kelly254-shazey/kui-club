<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\ForgotPasswordRequest;
use App\Services\Auth\ForgotPasswordService;
use Illuminate\Http\JsonResponse;

class ForgotPasswordController extends Controller
{
    /**
     * Request a password-reset link.
     */
    public function store(
        ForgotPasswordRequest $request,
        ForgotPasswordService $service
    ): JsonResponse {

        $service->sendResetLink(
            $request->validated()['email'],
            $request->ip()
        );

        // Always return the same response to prevent account enumeration.
        return response()->json([
            'success' => true,
            'message' => 'If the account is eligible, a password reset email will be sent.',
            'data' => null,
        ], 200);
    }
}
