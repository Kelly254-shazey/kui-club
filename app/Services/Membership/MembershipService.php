<?php

namespace App\Services\Membership;

use App\Models\User;
use App\Payments\PaymentProviderManager;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class MembershipService
{
    public function __construct(
        private PaymentProviderManager $paymentProviderManager
    ) {}

    /**
     * Retrieve active membership plans.
     */
    public function getAvailablePlans()
    {
        return DB::table('membership_plans')
            ->where('is_active', true)
            ->select([
                'membership_plan_id',
                'plan_code',
                'plan_name',
                'description',
                'price_amount',
                'currency',
                'duration_days',
                'premium_features',
            ])
            ->orderBy('price_amount')
            ->get();
    }

    /**
     * Create a pending membership checkout and initiate provider payment.
     */
    public function initiateCheckout(
        User $user,
        array $data
    ): array {
        if (app(PaymentWebhookVerifierInterface::class) instanceof UnconfiguredPaymentWebhookVerifier) {
            abort(503, 'Membership payments are not available. Please try again later.');
        }

        $providerName = config(
            'services.kui_payment.provider',
            'unconfigured'
        );

        // Step 1: Create the pending payment through the stored procedure.
        $result = DB::select(
            'CALL sp_create_membership_checkout(?, ?, ?, ?)',
            [
                $user->user_id,
                $data['membership_plan_id'],
                $providerName,
                $data['idempotency_key'],
            ]
        );

        if (empty($result)) {
            throw new RuntimeException(
                'Checkout procedure returned no result.'
            );
        }

        $paymentTransactionId =
            $result[0]->payment_transaction_id;

        $membershipId = $result[0]->membership_id;

        // Step 2: Retrieve authoritative payment details from the database.
        $payment = DB::table('payment_transactions')
            ->where(
                'payment_transaction_id',
                $paymentTransactionId
            )
            ->where('user_id', $user->user_id)
            ->first([
                'payment_transaction_id',
                'provider_name',
                'amount',
                'currency',
                'status',
                'provider_reference',
                'checkout_reference',
            ]);

        if (!$payment) {
            throw new RuntimeException(
                'Could not retrieve the created payment transaction.'
            );
        }

        // Step 3: If provider references already exist, return the
        // existing checkout instead of initiating another STK Push.
        if (
            !empty($payment->provider_reference)
            && $payment->status === 'pending'
        ) {
            return [
                'payment_transaction_id' => $paymentTransactionId,
                'membership_id' => $membershipId,
                'provider_reference' => $payment->provider_reference,
                'checkout_reference' => $payment->checkout_reference,
                'checkout_url' => null,
                'status' => 'pending',
            ];
        }

        // Step 4: Build provider checkout data.
        // Amount and currency come from the database, not the request.
        $checkout = [
            'payment_transaction_id' => $payment->payment_transaction_id,
            'amount' => $payment->amount,
            'currency' => $payment->currency,
            'phone_number' => $data['phone_number'],
            'customer_name' => trim(
                ($user->first_name ?? '') . ' ' .
                ($user->last_name ?? '')
            ),
        ];

        // Step 5: Initiate payment with the selected provider.
        $providerCheckout = $this->processProviderCheckout(
            $user,
            $checkout
        );

        // Step 6: Return the complete checkout information.
        return array_merge(
            [
                'membership_id' => $membershipId,
            ],
            $providerCheckout
        );
    }

    /**
     * Initiate payment and record provider references.
     */
    public function processProviderCheckout(
        User $user,
        array $checkout
    ): array {
        $provider = $this->paymentProviderManager->resolve();

        $providerResult = $provider->initiateCheckout($checkout);

        if (
            empty($providerResult['provider_reference'])
            || !array_key_exists(
                'checkout_reference',
                $providerResult
            )
        ) {
            throw new RuntimeException(
                'Payment provider returned an invalid checkout response.'
            );
        }

        // Record provider references through the stored procedure.
        DB::select(
            'CALL sp_record_provider_checkout(?, ?, ?, ?)',
            [
                $checkout['payment_transaction_id'],
                $user->user_id,
                $providerResult['provider_reference'],
                $providerResult['checkout_reference'],
            ]
        );

        return [
            'payment_transaction_id' =>
                $checkout['payment_transaction_id'],

            'provider_reference' =>
                $providerResult['provider_reference'],

            'checkout_reference' =>
                $providerResult['checkout_reference'],

            'checkout_url' =>
                $providerResult['checkout_url'] ?? null,

            'status' => 'pending',
        ];
    }
}
