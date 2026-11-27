<?php

use App\Models\User;
use Laravel\Sanctum\Sanctum;

it('rejects unauthenticated access', function (): void {
    $this->getJson('/api/user')->assertUnauthorized();
});

it('accepts a verified active account', function (): void {
    $user = new User;
    $user->setRawAttributes(['user_id' => 1, 'account_status' => 'active', 'email_verified_at' => '2026-01-01 00:00:00']);
    Sanctum::actingAs($user);

    $this->getJson('/api/user')->assertOk()->assertJsonPath('user_id', 1);
});

it('denies authenticated accounts that are suspended, deactivated or unverified', function (string $status, ?string $verifiedAt): void {
    $user = new User;
    $user->setRawAttributes(['user_id' => 1, 'account_status' => $status, 'email_verified_at' => $verifiedAt]);
    Sanctum::actingAs($user);

    $this->getJson('/api/user')->assertUnauthorized();
    $this->getJson('/api/v1/users/profile')->assertUnauthorized();
})->with([
    ['suspended', '2026-01-01 00:00:00'],
    ['deactivated', '2026-01-01 00:00:00'],
    ['pending_verification', null],
    ['pending_approval', '2026-01-01 00:00:00'],
    ['active', null],
]);

it('throttles repeated authentication requests', function (): void {
    for ($i = 0; $i < 5; $i++) {
        $this->postJson('/api/v1/auth/login', [])->assertUnprocessable();
    }
    $this->postJson('/api/v1/auth/login', [])->assertStatus(429);
});
