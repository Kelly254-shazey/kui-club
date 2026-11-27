<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Tests\TestCase;

class MembershipCheckoutTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();

        // This test deliberately uses the existing MySQL database.
        config([
            'database.default' => 'mysql',

            'database.connections.mysql.driver' => 'mysql',
            'database.connections.mysql.host' => '127.0.0.1',
            'database.connections.mysql.database' => 'kui_club',
            'database.connections.mysql.username' => 'root',
            'database.connections.mysql.url' => null,

            'services.kui_payment.provider' => 'payhero',

            'services.payhero.base_url' =>
                'https://backend.payhero.co.ke/api/v2',

            'services.payhero.username' => 'test_username',
            'services.payhero.password' => 'test_password',
            'services.payhero.channel_id' => 12345,

            'services.payhero.callback_url' =>
                'https://example.com/api/v1/membership/payments/webhook',

            'services.payhero.timeout' => 30,
        ]);

        DB::purge('mysql');
        DB::setDefaultConnection('mysql');

        // Safety guard: never run this test against another database.
        if (DB::connection('mysql')->getDatabaseName() !== 'kui_club') {
            throw new \RuntimeException(
                'Membership checkout test must use the kui_club database.'
            );
        }
    }

    public function test_it_creates_a_membership_checkout_using_mocked_payhero(): void
    {
        // Mock PayHero. No real HTTP request or M-Pesa prompt is sent.
        Http::fake([
            '*' => Http::response([
                'success' => true,
                'status' => 'QUEUED',
                'reference' => 'PH-TEST-MEMBERSHIP-002',
                'CheckoutRequestID' => 'ws_CO_MEMBERSHIP_TEST_002',
            ], 201),
        ]);

        // Retrieve the existing test account from MySQL.
        $user = User::query()->findOrFail(2);

        $idempotencyKey = 'kui-checkout-test-' . Str::uuid();

        // Ensure this unique key has not already been used.
        $this->assertDatabaseMissing(
            'payment_transactions',
            ['idempotency_key' => $idempotencyKey],
            'mysql'
        );

        // Authenticate as Tester1 and call the real checkout endpoint.
        $response = $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/membership/checkout', [
                'membership_plan_id' => 1,
                'idempotency_key' => $idempotencyKey,
                'phone_number' => '0712345678',
            ]);

        $response->assertCreated();

        // Find the payment transaction created by the stored procedure.
        $payment = DB::connection('mysql')
            ->table('payment_transactions')
            ->where('idempotency_key', $idempotencyKey)
            ->first();

        $this->assertNotNull(
            $payment,
            'The checkout procedure did not create a payment transaction.'
        );

        // Verify payment details.
        $this->assertSame(2, (int) $payment->user_id);
        $this->assertSame('payhero', $payment->provider_name);
        $this->assertEquals(30.00, (float) $payment->amount);
        $this->assertSame('KES', $payment->currency);
        $this->assertSame('pending', $payment->status);

        $this->assertSame(
            'PH-TEST-MEMBERSHIP-001',
            $payment->provider_reference
        );

        $this->assertSame(
            'ws_CO_MEMBERSHIP_TEST_001',
            $payment->checkout_reference
        );

        // Verify the associated membership is pending.
        $membership = DB::connection('mysql')
            ->table('memberships')
            ->where('membership_id', $payment->membership_id)
            ->first();

        $this->assertNotNull($membership);
        $this->assertSame(2, (int) $membership->user_id);
        $this->assertSame('pending', $membership->status);

        // Verify the mocked PayHero request.
        Http::assertSent(function (Request $request) {
            return str_ends_with($request->url(), '/payments')
                && $request->method() === 'POST'
                && $request['amount'] === 30
                && $request['phone_number'] === '0712345678'
                && $request['provider'] === 'm-pesa';
        });

        Http::assertSentCount(1);
    }



    public function test_it_reuses_an_existing_checkout_without_creating_duplicates(): void
    {
        $user = User::query()->findOrFail(1);

        // Reuse the exact key from the successful checkout.
        $idempotencyKey =
            'kui-checkout-test-8d4f6254-ad10-4d8a-a706-17863cec5ae2';

        $existingPayment = DB::connection('mysql')
            ->table('payment_transactions')
            ->where('idempotency_key', $idempotencyKey)
            ->first();

        $this->assertNotNull($existingPayment);

        $paymentCountBefore = DB::connection('mysql')
            ->table('payment_transactions')
            ->where('user_id', 1)
            ->count();

        $membershipCountBefore = DB::connection('mysql')
            ->table('memberships')
            ->where('user_id', 1)
            ->count();

        // PayHero must not receive another request.
        Http::fake();

        $response = $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/membership/checkout', [
                'membership_plan_id' => 1,
                'idempotency_key' => $idempotencyKey,
                'phone_number' => '0712345678',
            ]);

        $response->assertCreated();

        $response->assertJsonPath(
            'data.payment_transaction_id',
            (int) $existingPayment->payment_transaction_id
        );

        $response->assertJsonPath(
            'data.membership_id',
            (int) $existingPayment->membership_id
        );

        // No duplicate records should have been created.
        $this->assertSame(
            $paymentCountBefore,
            DB::connection('mysql')
                ->table('payment_transactions')
                ->where('user_id', 1)
                ->count()
        );

        $this->assertSame(
            $membershipCountBefore,
            DB::connection('mysql')
                ->table('memberships')
                ->where('user_id', 1)
                ->count()
        );

        Http::assertNothingSent();
    }

}
