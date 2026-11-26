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

    public function initiateCheckout(
        User $user,
        array $data
    ): array {
        $providerName = config(
            'services.kui_payment.provider',
            'unconfigured'
        );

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

        return [
            'payment_transaction_id' => $result[0]->payment_transaction_id,

            'membership_id' => $result[0]->membership_id,

            'status' => $result[0]->result_status,
        ];
    }

    public function processProviderCheckout(
        User $user,
        array $checkout
    ): array {
        $provider = $this->paymentProviderManager->resolve();

        $providerResult = $provider->initiateCheckout($checkout);

        if (
            empty($providerResult['provider_reference'])
            || ! array_key_exists('checkout_reference', $providerResult)
        ) {
            throw new RuntimeException(
                'Payment provider returned an invalid checkout response.'
            );
        }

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
            'payment_transaction_id' => $checkout['payment_transaction_id'],

            'provider_reference' => $providerResult['provider_reference'],

            'checkout_reference' => $providerResult['checkout_reference'],

            'checkout_url' => $providerResult['checkout_url'] ?? null,

            'status' => 'pending',
        ];
    }
}
