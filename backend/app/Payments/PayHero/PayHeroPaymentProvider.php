<?php

namespace App\Payments\PayHero;

use App\Payments\PayHero\PayHeroClient;
use App\Payments\PaymentProviderInterface;
use RuntimeException;

class PayHeroPaymentProvider implements PaymentProviderInterface
{
    public function __construct(
        private PayHeroClient $payHeroClient
    ) {}

    public function initiateCheckout(array $payment): array
    {
        $requiredFields = [
            'payment_transaction_id',
            'amount',
            'currency',
            'phone_number',
        ];

        foreach ($requiredFields as $field) {
            if (
                !isset($payment[$field]) ||
                $payment[$field] === ''
            ) {
                throw new RuntimeException(
                    "Missing required payment field: {$field}"
                );
            }
        }

        // This integration currently supports Kenyan M-Pesa payments only.
        if (strtoupper($payment['currency']) !== 'KES') {
            throw new RuntimeException(
                'PayHero M-Pesa checkout only supports KES.'
            );
        }

        // Accept values such as 500, 500.0 and 500.00,
        // but reject fractional amounts such as 500.50.
        $amount = (string) $payment['amount'];

        if (
            !preg_match('/^\d+(?:\.0{1,2})?$/', $amount) ||
            (float) $amount <= 0
        ) {
            throw new RuntimeException(
                'Payment amount must be a positive whole KES amount.'
            );
        }

        $transactionId = filter_var(
            $payment['payment_transaction_id'],
            FILTER_VALIDATE_INT
        );

        if ($transactionId === false || $transactionId <= 0) {
            throw new RuntimeException(
                'Invalid payment transaction ID.'
            );
        }

        $phoneNumber = trim($payment['phone_number']);

        if (!preg_match('/^(?:\+254|254|0)?[17]\d{8}$/', $phoneNumber)) {
            throw new RuntimeException(
                'The M-Pesa phone number is invalid.'
            );
        }

        $customerName = trim(
            (string) ($payment['customer_name'] ?? '')
        );

        if ($customerName === '') {
            $customerName = 'KUI Club Member';
        }

        // Stable reference for this payment transaction.
        $externalReference = 'KUI-MEM-' . $transactionId;

        $response = $this->payHeroClient->initiateStkPush(
            (int) $amount,
            $phoneNumber,
            $externalReference,
            $customerName
        );

        if (
            ($response['success'] ?? false) !== true ||
            ($response['status'] ?? null) !== 'QUEUED' ||
            !is_string($response['reference'] ?? null) ||
            trim($response['reference']) === '' ||
            !is_string($response['CheckoutRequestID'] ?? null) ||
            trim($response['CheckoutRequestID']) === ''
        ) {
            throw new RuntimeException(
                'PayHero did not return a valid queued checkout response.'
            );
        }

        return [
            'provider_reference' => $response['reference'],
            'checkout_reference' => $response['CheckoutRequestID'],
            'checkout_url' => null,
            'status' => 'pending',
        ];
    }
}
