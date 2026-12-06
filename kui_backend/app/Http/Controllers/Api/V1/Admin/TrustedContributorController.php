<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ApproveTrustedContributorRequest;
use App\Services\Auth\TrustedContributorApprovalService;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Throwable;

class TrustedContributorController extends Controller
{
    
    //Approve a trusted contributor registration.
    public function approve(
        ApproveTrustedContributorRequest $request,
        TrustedContributorApprovalService $approvalService
    ) {
        try {
            // Retrieve the validated contributor ID.
            $validated = $request->validated();

            // Get the authenticated administrator's ID.
            $adminId = (int) $request->user()->user_id;

            // Approve the contributor.
            $result = $approvalService->approve(
                (int) $validated['user_id'],
                $adminId
            );

            return response()->json([
                'success' => true,
                'message' => 'Trusted contributor approved successfully.',
                'data' => $result,
            ], 200);

        } catch (ValidationException $e) {
            // Preserve validation errors.
            throw $e;
        }catch (\Symfony\Component\HttpKernel\Exception\HttpExceptionInterface $e) {
            throw $e;
        }catch (Throwable $e) {
            // Log unexpected errors without exposing internal details.
            Log::error('Trusted contributor approval failed.', [
                'exception' => get_class($e),
                'message' => $e->getMessage(),
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Unable to approve trusted contributor. Please try again.',
                'data' => null,
            ], 500);
        }
    }

    
    //Display trusted contributors awaiting approval.
    public function pending(
        TrustedContributorApprovalService $approvalService
    ) {
        $contributors = $approvalService->getPendingContributors();

        return response()->json([
            'success' => true,
            'message' => 'Pending trusted contributors retrieved successfully.',
            'data' => $contributors,
        ]);
    }
}
