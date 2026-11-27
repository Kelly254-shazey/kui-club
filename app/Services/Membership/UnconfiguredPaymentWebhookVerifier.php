<?php

namespace App\Services\Membership;

class UnconfiguredPaymentWebhookVerifier implements PaymentWebhookVerifierInterface
{
    public function verify(
        array $payload,
        array $headers
    ): VerifiedPaymentData {
        throw new PaymentWebhookVerificationException(
            'Payment provider verification is not configured.'
        );
    }
}
