<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterRequest;
use App\Services\Auth\RegistrationService;
use App\Http\Requests\Auth\ContributorRegisterRequest;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

class RegisterController extends Controller
{
   
    // Handle student registration requests.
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

        } catch (ValidationException $e) {
            // Preserve Laravel validation errors and return HTTP 422.
            throw $e;

        } catch (RuntimeException $e) {
            // Return expected registration or email errors.
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
                'data' => null,
            ], 500);

        } catch (Throwable $e) {
            // Log unexpected errors.
            Log::error('Unexpected student registration error.', [
                'exception' => get_class($e),
                'message' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Registration failed. Please try again.',
                'data' => null,
            ], 500);
        }
    }

    /*
    Handle trusted contributor registration requests.
     Trusted contributors must verify their email and wait
     for administrator approval before accessing the platform.
    */
    public function storeContributor(
        ContributorRegisterRequest $request,
        RegistrationService $registrationService
    ) {
        // Retrieve only the fields validated by the Form Request.
        $validated = $request->validated();

        try {
            // Delegate contributor registration to the service.
            $registration = $registrationService->registerContributor($validated);

            return response()->json([
                'success' => true,
                'message' => 'Registration submitted successfully. Please verify your email. Your account will require administrator approval.',
                'data' => $registration,
            ], 201);

        } catch (ValidationException $e) {
            // Preserve validation errors and return HTTP 422.
            throw $e;

        } catch (RuntimeException $e) {
            // Return expected registration or email errors.
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
                'data' => null,
            ], 500);

        } catch (Throwable $e) {
            // Log unexpected errors.
            Log::error('Unexpected trusted contributor registration error.', [
                'exception' => get_class($e),
                'message' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Registration failed. Please try again.',
                'data' => null,
            ], 500);
        }
    }
}
