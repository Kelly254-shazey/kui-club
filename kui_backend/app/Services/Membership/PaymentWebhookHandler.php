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
        $verified = $this->verifier->verify($payload, $headers);

        if ($verified instanceof VerifiedPaymentData) {
            return $this->paymentService->processVerifiedPayment(
                $verified
            );
        }

        if ($verified instanceof VerifiedPaymentFailureData) {
            return $this->paymentService->processVerifiedFailure(
                paymentTransactionId: $verified->paymentTransactionId,
                providerName: $verified->providerName,
                providerEventId: $verified->providerEventId,
                providerReference: $verified->providerReference,
                failureCode: $verified->failureCode,
                failureMessage: $verified->failureMessage,
                payloadSha256: $verified->payloadSha256,
            );
        }

        throw new PaymentWebhookVerificationException(
            'Unsupported verified payment result.'
        );
    }
}