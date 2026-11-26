<?php

namespace App\Services\Membership;

final readonly class VerifiedPaymentData
{
    public function __construct(
        public int $paymentTransactionId,
        public string $providerName,
        public string $providerEventId,
        public string $providerReference,
        public string $amount,
        public string $currency,
        public string $payloadSha256,
    ) {}
}