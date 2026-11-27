<?php

namespace App\Services\Membership;

use App\Services\Membership\PayHero\PayHeroClient;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

class PaymentReconciliationService
{
    public function __construct(
        private PayHeroClient $payHeroClient
    ) {}

    public function reconcilePendingPayments(): array
    {
        $payments = DB::table('payment_transactions')
            ->where('provider_name', 'payhero')
            ->where('status', 'pending')
            ->where('created_at', '<=', now()->subMinutes(2))
            ->orderBy('created_at')
            ->limit(50)
            ->get();

        $results = [];

        foreach ($payments as $payment) {
            $id = $payment->payment_transaction_id;
            $reference = $payment->provider_reference;

            if (empty($reference)) {
                $results[] = [
                    'payment_transaction_id' => $id,
                    'status' => 'UNKNOWN',
                    'message' => 'Missing provider reference.',
                ];

                continue;
            }

            try {
                $response = $this->payHeroClient
                    ->getTransactionStatus($reference);

                $providerReference = $response['reference'] ?? null;
                $providerStatus = strtoupper(
                    trim((string) ($response['status'] ?? ''))
                );

                if (
                    !is_string($providerReference) ||
                    $providerReference !== $reference
                ) {
                    $resultStatus = 'REFERENCE_MISMATCH';
                } else {
                    $resultStatus = match ($providerStatus) {
                        'SUCCESS' => 'SUCCESS_REQUIRES_VERIFICATION',
                        'FAILED' => 'FAILED_REQUIRES_VERIFICATION',
                        'QUEUED' => 'QUEUED',
                        default => 'UNKNOWN',
                    };
                }

                $results[] = [
                    'payment_transaction_id' => $id,
                    'provider_reference' => $reference,
                    'provider_status' => $providerStatus ?: 'UNKNOWN',
                    'status' => $resultStatus,
                ];

            } catch (Throwable $exception) {
                Log::warning('Payment reconciliation lookup failed.', [
                    'payment_transaction_id' => $id,
                    'exception' => get_class($exception),
                ]);

                $results[] = [
                    'payment_transaction_id' => $id,
                    'status' => 'ERROR',
                    'message' => 'Unable to retrieve provider status.',
                ];
            }
        }

        return $results;
    }
}
