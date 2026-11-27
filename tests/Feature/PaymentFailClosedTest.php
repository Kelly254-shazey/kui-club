<?php

use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Laravel\Sanctum\Sanctum;

it('does not initiate a checkout when webhook verification is not configured', function (): void {
    Schema::create('membership_plans', function (Blueprint $table): void { $table->id('membership_plan_id'); });
    DB::table('membership_plans')->insert(['membership_plan_id' => 1]);
    $user = new User;
    $user->setRawAttributes(['user_id' => 1, 'account_status' => 'active', 'email_verified_at' => '2026-01-01 00:00:00']);
    Sanctum::actingAs($user);
    config(['services.kui_payment.provider' => 'payhero']);

    $this->postJson('/api/v1/membership/checkout', ['membership_plan_id' => 1, 'phone_number' => '0712345678', 'idempotency_key' => 'test-checkout'])->assertStatus(503)->assertJsonPath('message', 'Membership payments are not available. Please try again later.');
});

it('rejects unverified payment callbacks', function (): void {
    $this->postJson('/api/v1/membership/payments/webhook', ['status' => 'Success'])->assertUnauthorized();
});

it('normalizes verified payment procedure results into the declared response type', function (): void {
    DB::shouldReceive('select')->once()->with('CALL sp_process_verified_payment(?, ?, ?, ?, ?, ?, ?)', [7, 'test', 'event', 'reference', '30.00', 'KES', str_repeat('a', 64)])->andReturn([(object) ['payment_transaction_id' => 7, 'status' => 'succeeded']]);
    $verified = new \App\Services\Membership\VerifiedPaymentData(7, 'test', 'event', 'reference', '30.00', 'KES', str_repeat('a', 64));
    expect(app(\App\Services\Membership\MembershipPaymentVerificationService::class)->processVerifiedPayment($verified))->toBe(['payment_transaction_id' => 7, 'status' => 'succeeded']);
});
