<?php

namespace App\Payments;

use RuntimeException;

class PaymentProviderManager
{
    public function resolve(): PaymentProviderInterface
    {
        $provider = config(
            'services.kui_payment.provider',
            'unconfigured'
        );

        return match ($provider) {
            'mock' => app(MockPaymentProvider::class),

            'payhero' => app(PayHeroPaymentProvider::class),

            default => throw new RuntimeException(
                'No supported payment provider is configured.'
            ),
        };
    }
}
