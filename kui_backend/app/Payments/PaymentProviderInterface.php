<?php

namespace App\Payments;

interface PaymentProviderInterface
{
    // Initiate a checkout with the payment provider.
    public function initiateCheckout(array $payment): array;
}
