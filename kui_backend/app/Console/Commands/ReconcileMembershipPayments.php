<?php

namespace App\Console\Commands;

use App\Services\Membership\PaymentReconciliationService;
use Illuminate\Console\Command;

class ReconcileMembershipPayments extends Command
{
    protected $signature = 'membership:reconcile-payments';

    protected $description = 'Check pending PayHero membership payments';

    public function handle(
        PaymentReconciliationService $service
    ): int {
        $results = $service->reconcilePendingPayments();

        if (empty($results)) {
            $this->info('No pending payments to reconcile.');

            return self::SUCCESS;
        }

        $rows = array_map(fn ($result) => [
            $result['payment_transaction_id'],
            $result['provider_status'] ?? 'N/A',
            $result['status'],
        ], $results);

        $this->table(
            ['Transaction ID', 'PayHero Status', 'Reconciliation Result'],
            $rows
        );

        $this->info('Reconciliation completed. No payment records were modified.');

        return self::SUCCESS;
    }
}
