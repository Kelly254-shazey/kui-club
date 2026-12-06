<?php

namespace App\Http\Controllers\Api\V1\Academic;

use App\Http\Controllers\Controller;
use App\Services\Academic\EmailDomainPolicyService;
use App\Http\Requests\Academic\StoreEmailDomainPolicyRequest;
use Illuminate\Http\JsonResponse;

class EmailDomainPolicyController extends Controller
{
    /**
     * Retrieve all email domain policies for administrators.
     */
    public function index(
        EmailDomainPolicyService $policyService
    ): JsonResponse {
        $policies = $policyService->getAllPolicies();

        return response()->json([
            'success' => true,
            'message' => 'Email domain policies retrieved successfully.',
            'data' => $policies,
        ], 200);
    }


    
    //Create a new email domain policy.
    public function store(
        StoreEmailDomainPolicyRequest $request,
        EmailDomainPolicyService $policyService
    ): JsonResponse {
        $policyId = $policyService->createPolicy(
            $request->validated()
        );

        return response()->json([
            'success' => true,
            'message' => 'Email domain policy created successfully.',
            'data' => [
                'domain_policy_id' => $policyId,
            ],
        ], 201);
    }

}
