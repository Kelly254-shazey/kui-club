<?php

namespace App\Payments;

use App\Services\Membership\PayHero\PayHeroClient;
use App\Services\Membership\PaymentWebhookVerifierInterface;
use App\Services\Membership\PaymentWebhookVerificationException;
use App\Services\Membership\VerifiedPaymentData;
use Illuminate\Support\Facades\DB;
use App\Services\Membership\VerifiedPaymentFailureData;
use App\Services\Membership\PaymentStillProcessingException;

class PayHeroPaymentWebhookVerifier implements PaymentWebhookVerifierInterface
{
    public function __construct(
        private PayHeroClient $client
    ) {}

    public function verify(
        array $payload,
        array $headers
    ): VerifiedPaymentData|VerifiedPaymentFailureData {
        $callback = $payload['response'] ?? null;

        if (!is_array($callback)) {
            throw new PaymentWebhookVerificationException(
                'Invalid PayHero callback structure.'
            );
        }

        $externalReference = $callback['ExternalReference'] ?? null;
        $checkoutReference = $callback['CheckoutRequestID'] ?? null;
        $callbackStatus = strtoupper(
            (string) ($callback['Status'] ?? '')
        );

        if (
            !is_string($externalReference) ||
            !preg_match('/^KUI-MEM-(\d+)$/', $externalReference, $matches) ||
            !is_string($checkoutReference) ||
            $checkoutReference === ''
        ) {
            throw new PaymentWebhookVerificationException(
                'Missing or invalid payment references.'
            );
        }

        $transactionId = (int) $matches[1];

        $payment = DB::table('payment_transactions')
            ->where('payment_transaction_id', $transactionId)
            ->where('provider_name', 'payhero')
            ->first();

        if (!$payment) {
            throw new PaymentWebhookVerificationException(
                'Payment transaction not found.'
            );
        }

        if (
            $payment->status !== 'pending' &&
            $payment->status !== 'initiated'
        ) {
            throw new PaymentWebhookVerificationException(
                'Payment is not awaiting verification.'
            );
        }

        if (
            empty($payment->provider_reference) ||
            $payment->checkout_reference !== $checkoutReference
        ) {
            throw new PaymentWebhookVerificationException(
                'Payment references do not match.'
            );
        }

        // Independently check the transaction with PayHero.
        $status = $this->client->getTransactionStatus(
            $payment->provider_reference
        );

                $providerStatus = strtoupper(
            (string) ($status['status'] ?? '')
        );

        $providerReference = $status['reference'] ?? null;

        if ($providerReference !== $payment->provider_reference) {
            throw new PaymentWebhookVerificationException(
                'PayHero transaction reference does not match.'
            );
        }

        // Handle independently confirmed payment failure.
        if ($providerStatus === 'FAILED') {
            $resultCode = $callback['ResultCode'] ?? null;
            $resultDescription = $callback['ResultDesc'] ?? null;

            if (
                !is_numeric($resultCode) ||
                (int) $resultCode === 0 ||
                !is_string($resultDescription) ||
                trim($resultDescription) === ''
            ) {
                throw new PaymentWebhookVerificationException(
                    'Invalid payment failure details.'
                );
            }

            $eventId = $callback['MerchantRequestID']
                ?? $callback['CheckoutRequestID']
                ?? null;

            if (!is_string($eventId) || trim($eventId) === '') {
                throw new PaymentWebhookVerificationException(
                    'Missing payment failure event identifier.'
                );
            }

            return new VerifiedPaymentFailureData(
                paymentTransactionId: (int) $payment->payment_transaction_id,
                providerName: 'payhero',
                providerEventId: $eventId,
                providerReference: $payment->provider_reference,
                failureCode: 'PAYHERO_' . (int) $resultCode,
                failureMessage: substr($resultDescription, 0, 500),
                payloadSha256: hash(
                    'sha256',
                    json_encode($payload, JSON_THROW_ON_ERROR)
                ),
            );
        }

        // Queued payments must not change database state.
        if ($providerStatus === 'QUEUED') {
            throw new PaymentStillProcessingException(
                'Payment is still queued.'
            );
        }

        // Continue with your existing successful-payment verification.
        if ($providerStatus !== 'SUCCESS') {
            throw new PaymentWebhookVerificationException(
                'Unrecognized PayHero payment status.'
            );
        }

        if (
            strtoupper((string) ($status['status'] ?? '')) !== 'SUCCESS' ||
            ($status['success'] ?? false) !== true ||
            ($status['reference'] ?? null) !== $payment->provider_reference
        ) {
            throw new PaymentWebhookVerificationException(
                'PayHero has not confirmed this payment.'
            );
        }

        // PayHero's published status response does not document
        // an amount field. Do not activate without independent
        // amount confirmation.
        $verifiedAmount = $status['amount'] ?? null;

        if (
            !is_numeric($verifiedAmount) ||
            number_format((float) $verifiedAmount, 2, '.', '') !==
                number_format((float) $payment->amount, 2, '.', '')
        ) {
            throw new PaymentWebhookVerificationException(
                'Independent payment amount confirmation is unavailable.'
            );
        }

        if (
            (int) ($callback['ResultCode'] ?? -1) !== 0 ||
            $callbackStatus !== 'SUCCESS' ||
            !is_numeric($callback['Amount'] ?? null) ||
            number_format((float) $callback['Amount'], 2, '.', '') !==
                number_format((float) $payment->amount, 2, '.', '')
        ) {
            throw new PaymentWebhookVerificationException(
                'Callback payment details do not match.'
            );
        }

        $eventId = $callback['MpesaReceiptNumber'] ?? null;

        if (!is_string($eventId) || trim($eventId) === '') {
            throw new PaymentWebhookVerificationException(
                'Missing payment event identifier.'
            );
        }

        $payloadHash = hash(
            'sha256',
            json_encode($payload, JSON_THROW_ON_ERROR)
        );

        return new VerifiedPaymentData(
            paymentTransactionId: (int) $payment->payment_transaction_id,
            providerName: 'payhero',
            providerEventId: $eventId,
            providerReference: $payment->provider_reference,
            amount: number_format((float) $payment->amount, 2, '.', ''),
            currency: $payment->currency,
            payloadSha256: $payloadHash,
        );
    }
}
