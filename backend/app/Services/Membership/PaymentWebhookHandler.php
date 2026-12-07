<?php

namespace App\Services\Membership;

class PaymentWebhookHandler
{
    public function __construct(
        private PaymentWebhookVerifierInterface $verifier,
        private MembershipPaymentVerificationService $paymentService
    ) {}

    public function handle(
        array $payload,
        array $headers
    ): array {
        // 1. Verify callback authenticity
        $verifiedPayment = $this->verifier->verify(
            $payload,
            $headers
        );

        // 2. Process only verified payment data
        return $this->paymentService->processVerifiedPayment(
            $verifiedPayment
        );
    }
}
