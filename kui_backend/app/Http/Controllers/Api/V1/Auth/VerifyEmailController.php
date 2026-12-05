<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Exceptions\Auth\EmailVerificationException;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\VerifyEmailResquest;
use App\Services\Auth\EmailVerificationService;
use Illuminate\Http\JsonResponse;
use RuntimeException;

class VerifyEmailController extends Controller
{
    public function store(
        VerifyEmailResquest $request,
        EmailVerificationService $verificationService
    ): JsonResponse {
        // Retrieve the validated verification token.
        $validated = $request->validated();

        try {
            // Delegate verification logic to the service.
            $verification = $verificationService->verify(
                $validated['token']
            );
        } catch (EmailVerificationException $exception) {
            // Return a client error for invalid or expired tokens.
            return response()->json([
                'message' => $exception->getMessage(),
            ], 422);
        } catch (RuntimeException $exception) {
            // Return a generic server error without exposing internals.
            return response()->json([
                'message' => 'Unable to complete email verification.',
            ], 500);
        }

        return response()->json([
            'message' => 'Email verified successfully.',
            'data' => $verification,
        ], 200);
    }
}
