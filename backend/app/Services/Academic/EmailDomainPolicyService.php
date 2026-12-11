<?php

namespace App\Services\Academic;

use Illuminate\Support\Facades\DB;

class EmailDomainPolicyService
{
    /**
     * Retrieve all email domain policies for administrative review.
     *
     * Includes allowed and disallowed domains, as well as
     * global and department-specific policies.
     */
    public function getAllPolicies(): array
    {
        return DB::table('email_domain_policies')
            ->orderBy('email_domain')
            ->orderBy('department_id')
            ->get([
                'domain_policy_id',
                'email_domain',
                'department_id',
                'is_allowed',
                'requires_registration_no',
                'requires_manual_approval',
                'approved_by',
                'approved_at',
                'policy_notes',
            ])
            ->toArray();
    }


   
    //Create a new email domain policy
    public function createPolicy(array $data): int
    {
        return (int) DB::table('email_domain_policies')
            ->insertGetId([
                'email_domain' => $data['email_domain'],
                'department_id' => $data['department_id'] ?? null,
                'is_allowed' => true,
                'requires_registration_no' =>
                    $data['requires_registration_no'] ?? true,
                'requires_manual_approval' =>
                    $data['requires_manual_approval'] ?? false,
                'approved_by' => null,
                'approved_at' => null,
                'policy_notes' => $data['policy_notes'] ?? null,
            ]);
    }

}
