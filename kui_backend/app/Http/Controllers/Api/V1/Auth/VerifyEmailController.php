<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\VerifyEmailResquest;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class VerifyEmailController extends Controller
{
    public function store(VerifyEmailResquest $request): JsonResponse
    {
        // Validate the verification token.
        $validated = $request->validated();

        // Hash the plain token before sending it to MySQL.
        $tokenHash = hash('sha256', $validated['token']);

        $result = DB::select(
            'CALL sp_verify_student_email(?)',
            [$tokenHash]
        );

        if (empty($result)) {
            Log::error('Email verification procedure returned no result.');

            return response()->json([
                'message' => 'Unable to complete email verification.',
            ], 500);
        }

        $verification = $result[0];

        return response()->json([
            'message' => 'Email verified successfully.',
            'data' => [
                'user_id' => $verification->user_id,
                'account_status' => $verification->account_status,
            ],
        ], 200);
    }
}
