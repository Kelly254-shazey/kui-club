<?php

namespace App\Services\Auth;

use App\Exceptions\Auth\EmailVerificationException;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use RuntimeException;

class EmailVerificationService
{
   
    //Verify a student's email using the existing stored procedure.
    
    public function verify(string $token): array
    {
        // Hash the plain token before sending it to MySQL.
        $tokenHash = hash('sha256', $token);

        try {
            // The stored procedure validates and consumes the token.
            $result = DB::select(
                'CALL sp_verify_student_email(?)',
                [$tokenHash]
            );
        } catch (QueryException $exception) {
            $databaseMessage = $exception->errorInfo[2] ?? '';

            // These are expected verification failures returned by
            // the stored procedure, not unexpected server errors.
            $expectedErrors = [
                'Email verification token is invalid, expired or already used.',
                'Account is not awaiting email verification.',
            ];

            foreach ($expectedErrors as $expectedError) {
                if (str_contains($databaseMessage, $expectedError)) {
                    throw new EmailVerificationException(
                        'This verification link is invalid, expired, or already used.'
                    );
                }
            }

            // Avoid logging SQL details or token hashes.
            Log::error('Email verification procedure failed.', [
                'exception_class' => get_class($exception),
            ]);

            throw new RuntimeException(
                'Unable to complete email verification.',
                0,
                $exception
            );
        }

        // Ensure the stored procedure returned the expected result.
        $verification = $result[0] ?? null;

        if (
            $verification === null
            || !isset(
                $verification->user_id,
                $verification->account_status
            )
        ) {
            Log::error(
                'Email verification procedure returned an unexpected result.'
            );

            throw new RuntimeException(
                'Unable to complete email verification.'
            );
        }

        return [
            'user_id' => $verification->user_id,
            'account_status' => $verification->account_status,
        ];
    }
}
