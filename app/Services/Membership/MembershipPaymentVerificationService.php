<?php

namespace App\Services\Membership;

use Illuminate\Support\Facades\DB;

class MembershipPaymentVerificationService
{
    public function processVerifiedPayment(
        VerifiedPaymentData $payment
    ): array {
        $result = DB::select(
            'CALL sp_process_verified_payment(?, ?, ?, ?, ?, ?, ?)',
            [
                $payment->paymentTransactionId,
                $payment->providerName,
                $payment->providerEventId,
                $payment->providerReference,
                $payment->amount,
                $payment->currency,
                $payment->payloadSha256,
            ]
        );

        return (array) ($result[0] ?? []);
    }

    public function processVerifiedFailure(
        int $paymentTransactionId,
        string $providerName,
        string $providerEventId,
        string $providerReference,
        string $failureCode,
        string $failureMessage,
        string $payloadSha256
    ): array {
        $result = DB::select(
            'CALL sp_record_verified_payment_failure(?, ?, ?, ?, ?, ?, ?)',
            [
                $paymentTransactionId,
                $providerName,
                $providerEventId,
                $providerReference,
                $failureCode,
                $failureMessage,
                $payloadSha256,
            ]
        );

        return (array) ($result[0] ?? []);
    }
}