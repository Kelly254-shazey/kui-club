<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMembershipCheckoutRequest;
use App\Services\MembershipService;

class MembershipController extends Controller
{
    public function __construct(
        private MembershipService $membershipService
    ) {}

    /**
     * List available membership plans.
     */
    public function plans()
    {
        return response()->json([
            'message' => 'Membership plans retrieved successfully.',
            'data' => $this->membershipService->getAvailablePlans(),
        ]);
    }

    public function initiateCheckout(
        StoreMembershipCheckoutRequest $request
    ) {
        $result = $this->membershipService->initiateCheckout(
            $request->user(),
            $request->validated()
        );

        return response()->json([
            'message' => 'Membership checkout initiated successfully.',
            'data' => $result,
        ], 201);
    }
}
