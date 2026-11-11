<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class VerifyEmailController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        // Validate the verification token.
        $validated = $request->validate([
            'token' => [
                'required',
                'string',
                'size:64',
                'regex:/\A[a-fA-F0-9]{64}\z/',
            ],
        ]);

        // Hash the plain token before sending it to MySQL.
        $tokenHash = hash('sha256', $validated['token']);

        try {
            // Execute the existing stored procedure.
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

        } catch (QueryException $exception) {

            $errorMessage = $exception->getMessage();

            // Handle expected verification failures.
            if (
                str_contains(
                    $errorMessage,
                    'Email verification token is invalid, expired or already used.'
                ) ||
                str_contains(
                    $errorMessage,
                    'Account is not awaiting email verification.'
                )
            ) {
                return response()->json([
                    'message' => 'The verification token is invalid, expired, or already used.',
                ], 422);
            }

            // Do not expose database errors to API clients.
            Log::error('Unexpected email verification database error.', [
                'exception_class' => get_class($exception),
            ]);

            return response()->json([
                'message' => 'An error occurred while verifying your email.',
            ], 500);
        }
    }
}

