<?php

namespace App\Services\Membership;

interface PaymentVerificationInterface
{
    public function verify(array $payload, array $headers): array;
}