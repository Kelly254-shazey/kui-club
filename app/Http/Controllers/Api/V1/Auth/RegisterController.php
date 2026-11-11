<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rule;
use Illuminate\Support\Facades\Validator;
use Throwable;

class RegisterController extends Controller
{
    // Handle the registration of a new student
    public function store(Request $request)
    {
        // sanitize the email and registration number to lowercase and trim whitespace       
        $request->merge([
            'email' => strtolower(trim($request->input('email', ''))),
            'registration_no' => strtolower(trim($request->input('registration_no', ''))),
        ]);

        $validator = Validator::make($request->all(), [
            'registration_no' => [
                'required',
                'string',
                'max:40',
                Rule::unique('users', 'registration_no'),
            ],
            'email' => [
                'required',
                'email',
                'max:254',
                Rule::unique('users', 'email'),
            ],
            'password' => 'required|string|min:8|confirmed',
            'first_name' => 'required|string|max:100',
            'last_name' => 'required|string|max:100',
            'department_id' => [
                'required',
                'integer',
                Rule::exists('departments', 'department_id'),
            ],
        ]);

        // Custom validation after the initial validation rules has been passed
        $validator->after(function ($validator) use ($request) {

            // Retrieve the selected department.
            $department = DB::table('departments')
                ->where('department_id', $request->department_id)
                ->first();

            // If the department does not exist, we can skip further validation
            if (!$department) {
                return;
            }

            // Validate email format.
            $emailMatch = [];

            //check if the email matches the expected format for the department
            if (!preg_match(
                '#^(com|bit)([0-9]{4})([0-9]{2})@student\.kibu\.ac\.ke$#i',
                $request->email,
                $emailMatch
                /* emailMatch[0] => full matched email
                emailMatch[1] => department code (com or bit)
                emailMatch[2] => The matched 4-digit
                emailMatch[3] => year of admission (2-digit)*/
            )) {
                $validator->errors()->add(
                    'email',
                    'Email must follow the format com...@student.kibu.ac.ke or bit...@student.kibu.ac.ke.'
                );

                return;
            }

            // Validate registration number format.
            $registrationMatch = [];
            //check if the registration number matches the expected format for the department
            if (!preg_match(
                '#^(com|bit)/([0-9]{4})/([0-9]{2})$#i',
                $request->registration_no,
                $registrationMatch
                /* registrationMatch[0] => full matched registration number
                registrationMatch[1] => department code (com or bit)
                registrationMatch[2] => The matched 4-digit
                registrationMatch[3] => year of admission (2-digit)*/ 
            )) {
                $validator->errors()->add(
                    'registration_no',
                    'Registration number must follow the format com/.../... or bit/.../...'
                );

                return;
            }

            // Both identifiers must match the selected department.
            $departmentCode = strtolower($department->department_code);

            if (
                strtolower($emailMatch[1]) !== $departmentCode ||
                strtolower($registrationMatch[1]) !== $departmentCode
            ) {
                $validator->errors()->add(
                    'department_id',
                    'The email and registration number must match the selected department.'
                );
            }

            // The numeric portions must also correspond.
            if (
                $emailMatch[2] !== $registrationMatch[2] ||
                $emailMatch[3] !== $registrationMatch[3]
            ) {
                $validator->errors()->add(
                    'registration_no',
                    'The email and registration number do not correspond.'
                );
            }
        });

        $validated = $validator->validate();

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
            || ! isset(  //Determine if a variable is declared and is different than NULL
                $registration->user_id,
                $registration->account_status,
                $registration->manual_approval_required
            )
        ) {
            Log::error('Student registration procedure returned an unexpected result.');

            return response()->json(['message' => 'Registration failed. Please try again.'], 500);
        }

        // Send the original token to the student's email
        try {
            Mail::raw(
                "Please verify your email using the following token: .$emailVerificationToken . 
                This token will expire in 24 hours.",
                function ($message) use ($validated) {
                    $message->to($validated['email'])
                        ->subject('Email Verification');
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
                'verification_token' => $emailVerificationToken, // Return the original token for testing purposes
                'user_id' => $registration->user_id,
                'account_status' => $registration->account_status,
                'manual_approval_required' => (bool) $registration->manual_approval_required,
            ],
        ], 201);

    }
}
