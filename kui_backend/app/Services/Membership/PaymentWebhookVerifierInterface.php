<?php

namespace App\Services\Membership;

interface PaymentWebhookVerifierInterface
{
    /**
     * Authenticate the provider callback and validate its contents.
     */
    /**
     * @throws PaymentWebhookVerificationException
     */
    public function verify(
        array $payload,
        array $headers
    ): VerifiedPaymentData|VerifiedPaymentFailureData;
}
