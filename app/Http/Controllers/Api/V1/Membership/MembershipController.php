<?php

namespace App\Http\Controllers\Api\V1\Membership;

use App\Http\Controllers\Controller;
use App\Http\Requests\Membership\StoreMembershipCheckoutRequest;
use App\Services\Membership\MembershipService;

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
