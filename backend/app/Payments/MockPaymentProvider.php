<?php

namespace App\Payments;

class MockPaymentProvider implements PaymentProviderInterface
{
    public function initiateCheckout(array $payment): array
    {
        throw new \RuntimeException(
            'Mock payment provider is not configured for checkout.'
        );
    }
}
