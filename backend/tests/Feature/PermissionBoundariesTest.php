<?php

use App\Models\User;
use Laravel\Sanctum\Sanctum;

it('protects the moderation report detail endpoint', function (): void {
    $this->getJson('/api/v1/moderation/reports/1')->assertUnauthorized();
    $user = Mockery::mock(User::class)->makePartial();
    $user->setRawAttributes(['user_id' => 10, 'account_status' => 'active', 'email_verified_at' => '2026-01-01 00:00:00']);
    $user->shouldReceive('hasPermission')->with('moderation.review')->andReturn(false);
    Sanctum::actingAs($user);
    $this->getJson('/api/v1/moderation/reports/1')->assertForbidden();
});

it('requires event management permission to create and update events', function (): void {
    $user = Mockery::mock(User::class)->makePartial();
    $user->setRawAttributes(['user_id' => 10, 'account_status' => 'active', 'email_verified_at' => '2026-01-01 00:00:00']);
    $user->shouldReceive('hasPermission')->with('events.manage')->andReturn(false);
    Sanctum::actingAs($user);
    $this->postJson('/api/v1/events', [])->assertForbidden();
    $this->putJson('/api/v1/events/1', [])->assertForbidden();
});

it('restricts the user directory to users with administrative permission', function (): void {
    $this->getJson('/api/v1/users')->assertUnauthorized();
    $user = Mockery::mock(User::class)->makePartial();
    $user->setRawAttributes(['user_id' => 10, 'account_status' => 'active', 'email_verified_at' => '2026-01-01 00:00:00']);
    $user->shouldReceive('hasPermission')->with('users.manage')->andReturn(false);
    Sanctum::actingAs($user);
    $this->getJson('/api/v1/users')->assertForbidden();
});

it('can resolve the event and project services', function (): void {
    expect(app(\App\Services\Events\EventService::class))->toBeInstanceOf(\App\Services\Events\EventService::class)
        ->and(app(\App\Services\Projects\ProjectService::class))->toBeInstanceOf(\App\Services\Projects\ProjectService::class)
        ->and(app(\App\Services\Projects\ProjectCommentService::class))->toBeInstanceOf(\App\Services\Projects\ProjectCommentService::class);
});

it('requires explicit create and rating permissions even for authenticated accounts', function (): void {
    $user = Mockery::mock(User::class)->makePartial();
    $user->setRawAttributes(['user_id' => 10, 'account_status' => 'active', 'email_verified_at' => '2026-01-01 00:00:00']);
    $user->shouldReceive('hasPermission')->andReturn(false);
    Sanctum::actingAs($user);
    $this->postJson('/api/v1/projects', [])->assertForbidden();
    $this->postJson('/api/v1/ideas', [])->assertForbidden();
    $this->postJson('/api/v1/projects/1/ratings', [])->assertForbidden();
});
