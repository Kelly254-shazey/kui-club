<?php

use App\Models\User;
use App\Services\Admin\AdminDashboardService;
use App\Services\Admin\AdminSettingsService;
use App\Services\Admin\FeatureFlagService;
use Laravel\Sanctum\Sanctum;

beforeEach(function (): void {
    $this->admin = Mockery::mock(User::class)->makePartial();
    $this->admin->setRawAttributes(['user_id' => 99, 'account_status' => 'active', 'email_verified_at' => '2026-01-01 00:00:00']);

    $this->dashboardService = Mockery::mock(AdminDashboardService::class);
    $this->settingsService = Mockery::mock(AdminSettingsService::class);
    $this->featureFlagService = Mockery::mock(FeatureFlagService::class);

    $this->app->instance(AdminDashboardService::class, $this->dashboardService);
    $this->app->instance(AdminSettingsService::class, $this->settingsService);
    $this->app->instance(FeatureFlagService::class, $this->featureFlagService);
});

it('requires authentication for administrative endpoints', function (): void {
    $this->getJson('/api/v1/admin/dashboard')->assertUnauthorized();
    $this->getJson('/api/v1/admin/settings')->assertUnauthorized();
    $this->getJson('/api/v1/admin/feature-flags')->assertUnauthorized();
});

it('rejects users without the required permission', function (): void {
    $this->admin->shouldReceive('hasPermission')
        ->andReturn(false);
    Sanctum::actingAs($this->admin);

    $this->getJson('/api/v1/admin/dashboard')->assertForbidden();
    $this->getJson('/api/v1/admin/settings')->assertForbidden();
    $this->getJson('/api/v1/admin/feature-flags')->assertForbidden();
});

it('returns all eight dashboard kpi fields', function (): void {
    $this->admin->shouldReceive('hasPermission')
        ->with('users.manage')
        ->andReturn(true);
    Sanctum::actingAs($this->admin);

    $this->dashboardService->shouldReceive('getOverview')
        ->once()
        ->andReturn([
            'active_users' => 11,
            'active_memberships' => 4,
            'content_pending_review' => 3,
            'open_reports' => 2,
            'open_appeals' => 1,
            'upcoming_events' => 5,
            'pending_payments' => 6,
            'failed_notification_deliveries' => 7,
        ]);

    $this->getJson('/api/v1/admin/dashboard')
        ->assertOk()
        ->assertJsonPath('success', true)
        ->assertJsonPath('data.active_users', 11)
        ->assertJsonPath('data.active_memberships', 4)
        ->assertJsonPath('data.content_pending_review', 3)
        ->assertJsonPath('data.open_reports', 2)
        ->assertJsonPath('data.open_appeals', 1)
        ->assertJsonPath('data.upcoming_events', 5)
        ->assertJsonPath('data.pending_payments', 6)
        ->assertJsonPath('data.failed_notification_deliveries', 7);
});

it('lists and retrieves existing platform settings', function (): void {
    $this->admin->shouldReceive('hasPermission')
        ->with('settings.manage')
        ->andReturn(true);
    Sanctum::actingAs($this->admin);

    $this->settingsService->shouldReceive('list')
        ->once()
        ->andReturn([[
            'setting_key' => 'platform_name',
            'setting_value' => 'KUI Club',
            'description' => 'Public platform name.',
            'is_public' => true,
            'updated_by' => null,
            'updated_at' => '2026-11-11 00:27:21.412210',
        ]]);
    $this->settingsService->shouldReceive('find')
        ->with('platform_name')
        ->once()
        ->andReturn([
            'setting_key' => 'platform_name',
            'setting_value' => 'KUI Club',
            'description' => 'Public platform name.',
            'is_public' => true,
            'updated_by' => null,
            'updated_at' => '2026-11-11 00:27:21.412210',
        ]);

    $this->getJson('/api/v1/admin/settings')
        ->assertOk()
        ->assertJsonPath('success', true);

    $this->getJson('/api/v1/admin/settings/platform_name')
        ->assertOk()
        ->assertJsonPath('data.setting_key', 'platform_name')
        ->assertJsonPath('data.setting_value', 'KUI Club');
});

it('updates a setting and ignores server-controlled fields', function (): void {
    $this->admin->shouldReceive('hasPermission')
        ->with('settings.manage')
        ->andReturn(true);
    Sanctum::actingAs($this->admin);

    $this->settingsService->shouldReceive('update')
        ->once()
        ->with('platform_name', 'KUI ICT Club', $this->admin)
        ->andReturn([
            'setting_key' => 'platform_name',
            'setting_value' => 'KUI ICT Club',
            'description' => 'Public platform name.',
            'is_public' => true,
            'updated_by' => 99,
            'updated_at' => '2026-11-25 22:00:00.000000',
        ]);

    $this->putJson('/api/v1/admin/settings/platform_name', [
        'setting_value' => 'KUI ICT Club',
        'updated_by' => 999999,
        'setting_key' => 'attacker',
    ])
        ->assertOk()
        ->assertJsonPath('data.setting_value', 'KUI ICT Club')
        ->assertJsonPath('data.setting_key', 'platform_name');
});

it('rejects missing setting values and unknown settings', function (): void {
    $this->admin->shouldReceive('hasPermission')
        ->with('settings.manage')
        ->andReturn(true);
    Sanctum::actingAs($this->admin);

    $this->putJson('/api/v1/admin/settings/platform_name', [])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('setting_value');

    $this->settingsService->shouldReceive('find')
        ->with('not_a_setting')
        ->once()
        ->andReturnNull();

    $this->getJson('/api/v1/admin/settings/not_a_setting')
        ->assertNotFound();
});

it('lists and retrieves feature flags', function (): void {
    $this->admin->shouldReceive('hasPermission')
        ->with('settings.manage')
        ->andReturn(true);
    Sanctum::actingAs($this->admin);

    $this->featureFlagService->shouldReceive('list')
        ->once()
        ->andReturn([[
            'feature_key' => 'event_registration',
            'description' => 'Enable event registration workflows.',
            'is_enabled' => true,
            'rollout_percent' => 100,
            'updated_by' => null,
            'updated_at' => '2026-11-11 00:27:22.287591',
        ]]);
    $this->featureFlagService->shouldReceive('find')
        ->with('event_registration')
        ->once()
        ->andReturn([
            'feature_key' => 'event_registration',
            'description' => 'Enable event registration workflows.',
            'is_enabled' => true,
            'rollout_percent' => 100,
            'updated_by' => null,
            'updated_at' => '2026-11-11 00:27:22.287591',
        ]);

    $this->getJson('/api/v1/admin/feature-flags')
        ->assertOk();

    $this->getJson('/api/v1/admin/feature-flags/event_registration')
        ->assertOk()
        ->assertJsonPath('data.feature_key', 'event_registration')
        ->assertJsonPath('data.is_enabled', true)
        ->assertJsonPath('data.rollout_percent', 100);
});

it('enables disables and changes rollout for a feature flag', function (): void {
    $this->admin->shouldReceive('hasPermission')
        ->with('settings.manage')
        ->andReturn(true);
    Sanctum::actingAs($this->admin);

    $this->featureFlagService->shouldReceive('update')
        ->once()
        ->with('premium_membership', [
            'is_enabled' => true,
            'rollout_percent' => 25,
        ], $this->admin)
        ->andReturn([
            'feature_key' => 'premium_membership',
            'description' => 'Premium membership flag.',
            'is_enabled' => true,
            'rollout_percent' => 25,
            'updated_by' => 99,
            'updated_at' => '2026-11-25 22:00:00.000000',
        ]);

    $this->putJson('/api/v1/admin/feature-flags/premium_membership', [
        'is_enabled' => true,
        'rollout_percent' => 25,
        'updated_by' => 999999,
    ])
        ->assertOk()
        ->assertJsonPath('data.is_enabled', true)
        ->assertJsonPath('data.rollout_percent', 25);

    $this->featureFlagService->shouldReceive('update')
        ->once()
        ->with('premium_membership', ['is_enabled' => false], $this->admin)
        ->andReturn([
            'feature_key' => 'premium_membership',
            'description' => 'Premium membership flag.',
            'is_enabled' => false,
            'rollout_percent' => 25,
            'updated_by' => 99,
            'updated_at' => '2026-11-25 22:00:00.000000',
        ]);

    $this->putJson('/api/v1/admin/feature-flags/premium_membership', [
        'is_enabled' => false,
    ])
        ->assertOk()
        ->assertJsonPath('data.is_enabled', false)
        ->assertJsonPath('data.rollout_percent', 25);
});

it('rejects invalid feature flag updates and unknown flags', function (): void {
    $this->admin->shouldReceive('hasPermission')
        ->with('settings.manage')
        ->andReturn(true);
    Sanctum::actingAs($this->admin);

    $this->putJson('/api/v1/admin/feature-flags/premium_membership', [
        'rollout_percent' => -1,
    ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('rollout_percent');

    $this->putJson('/api/v1/admin/feature-flags/premium_membership', [
        'rollout_percent' => 101,
    ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('rollout_percent');

    $this->putJson('/api/v1/admin/feature-flags/premium_membership', [])
        ->assertUnprocessable();

    $this->featureFlagService->shouldReceive('update')
        ->with('not_a_flag', ['is_enabled' => true], $this->admin)
        ->once()
        ->andReturnNull();

    $this->putJson('/api/v1/admin/feature-flags/not_a_flag', [
        'is_enabled' => true,
    ])
        ->assertNotFound();
});
