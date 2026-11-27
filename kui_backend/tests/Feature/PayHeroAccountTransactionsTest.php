<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Http;
use App\Services\Membership\PayHero\PayHeroClient;
use Tests\TestCase;

class PayHeroAccountTransactionsTest extends TestCase
{
    public function test_it_retrieves_paginated_account_transactions(): void
    {
        config([
            'services.payhero.base_url' => 'https://backend.payhero.co.ke/api/v2',
            'services.payhero.username' => 'test-user',
            'services.payhero.password' => 'test-password',
            'services.payhero.timeout' => 30,
        ]);

        Http::fake([
            'backend.payhero.co.ke/api/v2/transactions*' => Http::response([
                'transactions' => [
                    [
                        'id' => 451,
                        'transaction_type' => 'service_charge',
                        'amount' => -6,
                        'transaction_reference' => 'EB7C4Z7RXC',
                        'provider_reference' => 'cost_EB7C4Z7RXC',
                    ],
                ],
                'pagination' => [
                    'count' => 1,
                    'page' => 2,
                    'per' => 20,
                    'num_pages' => 1,
                ],
            ], 200),
        ]);

        $client = app(PayHeroClient::class);

        $result = $client->getAccountTransactions(2, 20);

        $this->assertCount(1, $result['transactions']);
        $this->assertSame(
            'EB7C4Z7RXC',
            $result['transactions'][0]['transaction_reference']
        );

        Http::assertSent(function ($request) {
            return str_contains($request->url(), '/transactions')
                && $request['page'] == 2
                && $request['per'] == 20;
        });
    }
}
