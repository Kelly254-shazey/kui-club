<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterRequest;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class RegisterController extends Controller
{
    // Handle the registration of a new student
    public function store(RegisterRequest $request)
    {
        $validated = $request->validated();

        // Hash the password before storing it in the database
        $passwordHash = Hash::make($validated['password']);

        // Generate a secure email verification token
        $emailVerificationToken = bin2hex(random_bytes(32));

        // store only the hashed email verification token in the database
        $emailTokenHash = hash('sha256', $emailVerificationToken);

        // Register the user using a stored procedure
        $result = DB::select(
            'CALL sp_register_student(?, ?, ?, ?, ?, ?, ?)',
            [
                $validated['registration_no'],
                $validated['email'],
                $passwordHash,
                $validated['first_name'],
                $validated['last_name'],
                $validated['department_id'],
                $emailTokenHash,
            ]
        );
           
        $registration = $result[0] ?? null;

        if (
            $registration === null
            || ! isset(  // Determine if a variable is declared and is different than NULL
                $registration->user_id,
                $registration->account_status,
                $registration->manual_approval_required
            )
        ) {
            Log::error('Student registration procedure returned an unexpected result.');

            return response()->json(['message' => 'Registration failed. Please try again.'], 500);
        }

        $verificationUrl = rtrim(config('app.frontend_url'), '/') . '/verify-email?token=' . urlencode($emailVerificationToken);
        // Send the original token to the student's email
        try {
            Mail::send(
                'emails.customer-email-verification',
                [
                    'verificationUrl' => $verificationUrl,
                ],
                function ($message) use ($validated) {
                    $message->to($validated['email'])
                        ->subject('Verify Your KUI Club Email');
                }
            );
        } catch (Throwable $e) {
            // Log the error and return a response
            Log::error('Failed to send email verification: '.$e->getMessage());

            return response()->json(['message' => 'Failed to send verification email. Please contact support.'], 500);
        }

        return response()->json([
            'success' => true,
            'message' => 'Registration successful. Please check your email for verification instructions.',
            'data' => [
                'user_id' => $registration->user_id,
                'account_status' => $registration->account_status,
                'manual_approval_required' => (bool) $registration->manual_approval_required,
            ],
        ], 201);

    }
}
