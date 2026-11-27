<?php

namespace Tests\Feature;

use App\Payments\PayHeroPaymentWebhookVerifier;
use App\Services\Membership\PaymentWebhookVerificationException;
use App\Services\Membership\PaymentWebhookVerifierInterface;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class PayHeroPaymentWebhookVerifierTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.kui_payment.provider' => 'payhero',
            'services.payhero.base_url' => 'https://backend.payhero.co.ke/api/v2',
            'services.payhero.username' => 'test-user',
            'services.payhero.password' => 'test-password',
            'services.payhero.timeout' => 30,
        ]);
    }

    public function test_it_resolves_the_payhero_verifier(): void
    {
        $verifier = app(PaymentWebhookVerifierInterface::class);

        $this->assertInstanceOf(
            PayHeroPaymentWebhookVerifier::class,
            $verifier
        );
    }

    public function test_it_rejects_a_callback_without_response_data(): void
    {
        Http::fake();

        $verifier = app(PaymentWebhookVerifierInterface::class);

        try {
            $verifier->verify([], []);
            $this->fail('Expected webhook verification to fail.');
        } catch (PaymentWebhookVerificationException $exception) {
            $this->assertSame(
                'Invalid PayHero callback structure.',
                $exception->getMessage()
            );
        }

        Http::assertNothingSent();
    }

    public function test_it_rejects_an_invalid_external_reference(): void
    {
        Http::fake();

        $verifier = app(PaymentWebhookVerifierInterface::class);

        try {
            $verifier->verify([
                'response' => [
                    'ExternalReference' => 'INVALID-REFERENCE',
                    'CheckoutRequestID' => 'TEST-CHECKOUT-001',
                    'Status' => 'SUCCESS',
                ],
            ], []);

            $this->fail('Expected webhook verification to fail.');
        } catch (PaymentWebhookVerificationException $exception) {
            $this->assertSame(
                'Missing or invalid payment references.',
                $exception->getMessage()
            );
        }

        Http::assertNothingSent();
    }


    public function test_it_rejects_payment_when_provider_does_not_confirm_amount(): void
    {   
            config([
        'database.default' => 'mysql',
        'database.connections.mysql.database' => 'kui_club',
        'database.connections.mysql.host' => '127.0.0.1',
        'database.connections.mysql.username' => 'root',
        'database.connections.mysql.url' => null,
    ]);

        \Illuminate\Support\Facades\DB::purge('mysql');
        \Illuminate\Support\Facades\DB::setDefaultConnection('mysql');

        if (
            \Illuminate\Support\Facades\DB::connection('mysql')->getDatabaseName()
            !== 'kui_club'
        ) {
            throw new \RuntimeException('Unsafe database connection.');
        }
        // Use a pending payment already created by our checkout tests.
        $payment = \Illuminate\Support\Facades\DB::table('payment_transactions')
            ->where('provider_name', 'payhero')
            ->where('status', 'pending')
            ->whereNotNull('provider_reference')
            ->first();

        $this->assertNotNull($payment, 'A pending PayHero test payment is required.');

        Http::fake([
            'backend.payhero.co.ke/api/v2/transaction-status*' => Http::response([
                'success' => true,
                'status' => 'SUCCESS',
                'reference' => $payment->provider_reference,
            ], 200),
        ]);

        $verifier = app(PayHeroPaymentWebhookVerifier::class);

        try {
            $verifier->verify([
                'response' => [
                    'ExternalReference' => 'KUI-MEM-' . $payment->payment_transaction_id,
                    'CheckoutRequestID' => $payment->checkout_reference,
                    'Status' => 'SUCCESS',
                    'ResultCode' => 0,
                    'Amount' => $payment->amount,
                    'MpesaReceiptNumber' => 'TEST-RECEIPT-001',
                ],
            ], []);

            $this->fail('Expected verification to reject an unconfirmed amount.');
        } catch (\App\Services\Membership\PaymentWebhookVerificationException $exception) {
            $this->assertSame(
                'Independent payment amount confirmation is unavailable.',
                $exception->getMessage()
            );
        }

        Http::assertSent(fn ($request) =>
            str_contains($request->url(), '/transaction-status')
        );
    }

}
