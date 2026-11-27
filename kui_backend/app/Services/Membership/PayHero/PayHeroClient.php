<?php

namespace App\Services\Membership\PayHero;

use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class PayHeroClient
{
    private function request(): PendingRequest
    {
        $baseUrl = config('services.payhero.base_url');
        $username = config('services.payhero.username');
        $password = config('services.payhero.password');
        $timeout = (int) config('services.payhero.timeout', 30);

        if (
            !is_string($baseUrl) ||
            filter_var($baseUrl, FILTER_VALIDATE_URL) === false ||
            !is_string($username) ||
            !is_string($password) ||
            trim($username) === '' ||
            trim($password) === ''
        ) {
            throw new RuntimeException(
                'PayHero API configuration is incomplete.'
            );
        }

        return Http::baseUrl(rtrim($baseUrl, '/'))
            ->acceptJson()
            ->asJson()
            ->withBasicAuth($username, $password)
            ->connectTimeout(10)
            ->timeout($timeout);
    }

    /**
     * Initiate an M-Pesa STK Push.
     */
    public function initiateStkPush(
        int $amount,
        string $phoneNumber,
        string $externalReference,
        string $customerName
    ): array {
        $channelId = config('services.payhero.channel_id');
        $callbackUrl = config('services.payhero.callback_url');

        if ($amount <= 0) {
            throw new RuntimeException(
                'Payment amount must be greater than zero.'
            );
        }

        if (
            !is_numeric($channelId) ||
            (int) $channelId <= 0
        ) {
            throw new RuntimeException(
                'PayHero channel ID is missing or invalid.'
            );
        }

        if (
            !is_string($callbackUrl) ||
            filter_var($callbackUrl, FILTER_VALIDATE_URL) === false ||
            parse_url($callbackUrl, PHP_URL_SCHEME) !== 'https'
        ) {
            throw new RuntimeException(
                'A valid HTTPS PayHero callback URL is required.'
            );
        }

        if (!preg_match('/^(?:\+254|254|0)?[17]\d{8}$/', $phoneNumber)) {
            throw new RuntimeException(
                'The M-Pesa phone number is invalid.'
            );
        }

        $response = $this->request()->post('/payments', [
            'amount' => $amount,
            'phone_number' => $phoneNumber,
            'channel_id' => (int) $channelId,
            'provider' => 'm-pesa',
            'external_reference' => $externalReference,
            'customer_name' => $customerName,
            'callback_url' => $callbackUrl,
        ]);

        $response->throw();

        $data = $response->json();

        if (!is_array($data)) {
            throw new RuntimeException(
                'PayHero returned an invalid checkout response.'
            );
        }

        return $data;
    }

    /**
     * Retrieve the status of a PayHero transaction.
     */
    public function getTransactionStatus(string $reference): array
    {
        if (trim($reference) === '') {
            throw new RuntimeException(
                'A PayHero transaction reference is required.'
            );
        }

        $response = $this->request()->get(
            '/transaction-status',
            ['reference' => $reference]
        );

        $response->throw();

        $data = $response->json();

        if (!is_array($data)) {
            throw new RuntimeException(
                'PayHero returned an invalid status response.'
            );
        }

        return $data;
    }


/**
 * Retrieve PayHero account transactions.
 *
 * This is useful for reconciliation, but the returned account
 * ledger must not be treated as proof of an individual payment
 * until its transaction records are reliably correlated.
 */
    public function getAccountTransactions(
        int $page = 1,
        int $per = 20
    ): array {
        if ($page < 1 || $per < 1) {
            throw new \InvalidArgumentException(
                'Page and per-page values must be positive.'
            );
        }

        $response = $this->request()->get('/transactions', [
            'page' => $page,
            'per' => $per,
        ]);

        $response->throw();

        $data = $response->json();

        if (
            !is_array($data) ||
            !isset($data['transactions']) ||
            !is_array($data['transactions'])
        ) {
            throw new \UnexpectedValueException(
                'Invalid PayHero account transactions response.'
            );
        }

        return $data;
    }

}
