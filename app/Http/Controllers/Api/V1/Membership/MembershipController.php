<?php

namespace App\Http\Controllers\Api\V1\Membership;

use App\Http\Controllers\Controller;
use App\Http\Requests\Membership\StoreMembershipCheckoutRequest;
use App\Services\Membership\MembershipService;
use App\Support\ApiResponse;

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
        return ApiResponse::success(
            $this->membershipService->getAvailablePlans(),
            'Membership plans retrieved successfully.'
        );
    }

    public function initiateCheckout(
        StoreMembershipCheckoutRequest $request
    ) {
        $result = $this->membershipService->initiateCheckout(
            $request->user(),
            $request->validated()
        );

        return ApiResponse::success($result, 'Membership checkout initiated successfully.', 201);
    }
}
