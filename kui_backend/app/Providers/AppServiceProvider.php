<?php

namespace App\Providers;

use App\Models\User;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;
use App\Services\Membership\PaymentWebhookVerifierInterface;
use App\Services\Membership\UnconfiguredPaymentWebhookVerifier;
use App\Payments\PayHeroPaymentWebhookVerifier;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(
            PaymentWebhookVerifierInterface::class,
            function ($app) {
                if (config('services.kui_payment.provider') === 'payhero') {
                    return $app->make(PayHeroPaymentWebhookVerifier::class);
                }

                return $app->make(UnconfiguredPaymentWebhookVerifier::class);
            }
        );
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        // Define a gate that checks if the user has a specific permission
        Gate::define('permission', function (User $user, string $permission) {
            return $user->hasPermission($permission);
        });
    }
}
