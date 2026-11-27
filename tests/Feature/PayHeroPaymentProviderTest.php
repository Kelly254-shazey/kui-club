<?php

namespace Tests\Feature;

use App\Payments\PayHeroPaymentProvider;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Tests\TestCase;

class PayHeroPaymentProviderTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.payhero.base_url' => 'https://backend.payhero.co.ke/api/v2',
            'services.payhero.username' => 'test_username',
            'services.payhero.password' => 'test_password',
            'services.payhero.channel_id' => 12345,
            'services.payhero.callback_url' => 'https://example.com/api/v1/payments/webhook',
            'services.payhero.timeout' => 30,
        ]);
    }

    public function test_it_initiates_a_successful_stk_checkout(): void
    {
        Http::fake([
            '*' => Http::response([
                'success' => true,
                'status' => 'QUEUED',
                'reference' => 'PH-TEST-123',
                'CheckoutRequestID' => 'ws_CO_TEST_123',
            ], 201),
        ]);

        $provider = app(PayHeroPaymentProvider::class);

        $result = $provider->initiateCheckout([
            'payment_transaction_id' => 100,
            'amount' => '500.00',
            'currency' => 'KES',
            'phone_number' => '0712345678',
            'customer_name' => 'Test Student',
        ]);

        $this->assertSame('PH-TEST-123', $result['provider_reference']);
        $this->assertSame('ws_CO_TEST_123', $result['checkout_reference']);
        $this->assertSame('pending', $result['status']);

        Http::assertSent(function (Request $request) {
            return $request->url() === 'https://backend.payhero.co.ke/api/v2/payments'
                && $request->method() === 'POST'
                && $request['amount'] === 500
                && $request['phone_number'] === '0712345678'
                && $request['provider'] === 'm-pesa'
                && $request['external_reference'] === 'KUI-MEM-100';
        });
    }

    public function test_it_rejects_non_kes_currency(): void
    {
        Http::fake();

        $provider = app(PayHeroPaymentProvider::class);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage(
            'PayHero M-Pesa checkout only supports KES.'
        );

        try {
            $provider->initiateCheckout([
                'payment_transaction_id' => 100,
                'amount' => '500.00',
                'currency' => 'USD',
                'phone_number' => '0712345678',
            ]);
        } finally {
            Http::assertNothingSent();
        }
    }

    public function test_it_rejects_a_failed_payhero_response(): void
    {
        Http::fake([
            '*' => Http::response([
                'success' => false,
                'status' => 'FAILED',
                'message' => 'Checkout rejected',
            ], 200),
        ]);

        $provider = app(PayHeroPaymentProvider::class);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage(
            'PayHero did not return a valid queued checkout response.'
        );

        $provider->initiateCheckout([
            'payment_transaction_id' => 100,
            'amount' => '500.00',
            'currency' => 'KES',
            'phone_number' => '0712345678',
        ]);
    }
}
