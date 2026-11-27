<?php

namespace App\Services\Membership;

final readonly class VerifiedPaymentFailureData
{
    public function __construct(
        public int $paymentTransactionId,
        public string $providerName,
        public string $providerEventId,
        public string $providerReference,
        public string $failureCode,
        public string $failureMessage,
        public string $payloadSha256,
    ) {}
}