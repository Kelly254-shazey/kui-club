<?php

use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Laravel\Sanctum\Sanctum;

beforeEach(function (): void {
    Schema::create('notifications', function (Blueprint $table): void {
        $table->id('notification_id'); $table->unsignedBigInteger('user_id'); $table->string('notification_type');
        $table->string('title'); $table->string('body'); $table->timestamp('created_at');
        $table->timestamp('read_at')->nullable(); $table->timestamp('archived_at')->nullable();
    });
    DB::table('notifications')->insert([
        ['notification_id' => 1, 'user_id' => 1, 'notification_type' => 'event', 'title' => 'Mine', 'body' => 'My event', 'created_at' => now(), 'archived_at' => null],
        ['notification_id' => 2, 'user_id' => 2, 'notification_type' => 'event', 'title' => 'Private', 'body' => 'Other event', 'created_at' => now(), 'archived_at' => null],
        ['notification_id' => 3, 'user_id' => 1, 'notification_type' => 'event', 'title' => 'Archived', 'body' => 'Archived event', 'created_at' => now(), 'archived_at' => now()],
    ]);
});

it('requires authentication', function (): void {
    $this->getJson('/api/v1/notifications')->assertUnauthorized();
    $this->patchJson('/api/v1/notifications/read-all')->assertUnauthorized();
});

it('limits reads and updates to the authenticated user and keeps read operations idempotent', function (): void {
    $user = new User;
    $user->setRawAttributes(['user_id' => 1, 'account_status' => 'active', 'email_verified_at' => '2026-01-01 00:00:00']);
    Sanctum::actingAs($user);
    $this->getJson('/api/v1/notifications')->assertOk()->assertJsonCount(1, 'data.data')->assertJsonPath('data.data.0.title', 'Mine')->assertJsonPath('unread_count', 1)->assertJsonMissing(['title' => 'Private']);
    $this->patchJson('/api/v1/notifications/2/read')->assertNotFound();
    $this->patchJson('/api/v1/notifications/3/read')->assertNotFound();
    $this->patchJson('/api/v1/notifications/1/read')->assertOk();
    $this->getJson('/api/v1/notifications')->assertOk()->assertJsonPath('unread_count', 0);
    $firstRead = DB::table('notifications')->where('notification_id', 1)->value('read_at');
    expect($firstRead)->not->toBeNull();
    $this->patchJson('/api/v1/notifications/1/read')->assertOk();
    expect(DB::table('notifications')->where('notification_id', 1)->value('read_at'))->toBe($firstRead);
    $this->patchJson('/api/v1/notifications/read-all')->assertOk();
    expect(DB::table('notifications')->where('notification_id', 2)->value('read_at'))->toBeNull();
});
