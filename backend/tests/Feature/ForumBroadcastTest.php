<?php

use App\Events\ForumChanged;
use App\Models\User;
use App\Services\ForumBroadcast;
use Illuminate\Support\Facades\Event;
use Laravel\Sanctum\Sanctum;

beforeEach(function (): void {
    config(['broadcasting.default' => 'reverb', 'broadcasting.connections.reverb.key' => 'test-key', 'broadcasting.connections.reverb.secret' => 'test-secret', 'broadcasting.connections.reverb.app_id' => 'test-app']);
    require base_path('routes/channels.php');
});

it('requires an active authenticated user for forum subscription', function (): void {
    $this->postJson('/api/v1/broadcasting/auth', ['socket_id' => '123.456', 'channel_name' => 'private-forum'])->assertUnauthorized();
    $user = new User;
    $user->setRawAttributes(['user_id' => 1, 'account_status' => 'suspended', 'email_verified_at' => '2026-01-01 00:00:00']);
    Sanctum::actingAs($user);
    $this->postJson('/api/v1/broadcasting/auth', ['socket_id' => '123.456', 'channel_name' => 'private-forum'])->assertUnauthorized();
});

it('authorizes only the configured forum channel and exposes no private payload', function (): void {
    $user = new User;
    $user->setRawAttributes(['user_id' => 1, 'account_status' => 'active', 'email_verified_at' => '2026-01-01 00:00:00']);
    Sanctum::actingAs($user);
    $this->postJson('/api/v1/broadcasting/auth', ['socket_id' => '123.456', 'channel_name' => 'private-forum'])->assertOk()->assertJsonStructure(['auth']);
    $this->postJson('/api/v1/broadcasting/auth', ['socket_id' => '123.456', 'channel_name' => 'private-other'])->assertForbidden();
    $event = new ForumChanged;
    expect($event->broadcastWith())->toBe([])->and($event->broadcastOn()[0]->name)->toBe('private-forum');
});

it('does not emit an update when broadcasts are disabled', function (): void {
    config(['broadcasting.default' => 'null']);
    Event::fake([ForumChanged::class]);
    app(ForumBroadcast::class)->changed();
    Event::assertNotDispatched(ForumChanged::class);
});

it('emits an invalidation signal when broadcasting is enabled', function (): void {
    Event::fake([ForumChanged::class]);
    app(ForumBroadcast::class)->changed();
    Event::assertDispatched(ForumChanged::class);
});

it('does not turn a broadcast failure into an application failure', function (): void {
    config(['broadcasting.connections.reverb.options.host' => '127.0.0.1', 'broadcasting.connections.reverb.options.port' => 1, 'broadcasting.connections.reverb.options.scheme' => 'http', 'broadcasting.connections.reverb.options.useTLS' => false]);
    app(ForumBroadcast::class)->changed();
    expect(true)->toBeTrue();
});
