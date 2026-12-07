<?php

namespace App\Payments;

use App\Payments\PayHero\PayHeroPaymentProvider;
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
            'payhero' => app(PayHeroPaymentProvider::class),

            default => throw new RuntimeException(
                'No supported payment provider is configured.'
            ),
        };
    }
}
