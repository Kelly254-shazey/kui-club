<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterRequest;
use App\Services\Auth\RegistrationService;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

class RegisterController extends Controller
{
    
    //Handle student registration requests.
    public function store(
        RegisterRequest $request,
        RegistrationService $registrationService
    ) {
        // RegisterRequest handles request validation.
        $validated = $request->validated();

        try {
            // Delegate registration logic to the service.
            $registration = $registrationService->register($validated);

            return response()->json([
                'success' => true,
                'message' => 'Registration successful. Please check your email for verification instructions.',
                'data' => $registration,
            ], 201);

        } catch (RuntimeException $e) {
            // Return expected registration or email errors.
            return response()->json([
                'message' => $e->getMessage(),
            ], 500);

        } catch (Throwable $e) {
            // Log unexpected errors for debugging.
            Log::error(
                'Unexpected student registration error: ' . $e->getMessage()
            );

            return response()->json([
                'message' => 'Registration failed. Please try again.',
            ], 500);
        }
    }
}
