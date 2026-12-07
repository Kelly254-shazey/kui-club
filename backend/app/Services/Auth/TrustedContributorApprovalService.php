<?php

namespace App\Services\Auth;

use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class TrustedContributorApprovalService
{
    /**
     * Approve a trusted contributor's registration.
     *
     * This operation:
     * 1. Verifies the administrator has users.manage permission.
     * 2. Confirms the contributor has verified their email.
     * 3. Activates the contributor's account.
     * 4. Assigns the trusted_contributor role.
     * 5. Records the approval in security_events.
     *
     * All operations run in one database transaction.
     */
    public function approve(int $userId, int $adminId): array
    {
        return DB::transaction(function () use ($userId, $adminId) {

            // Verify that the acting administrator has the required permission.
            $hasPermission = DB::table('v_user_effective_permissions')
                ->where('user_id', $adminId)
                ->where('permission_key', 'users.manage')
                ->exists();

            if (! $hasPermission) {
                abort(403, 'You do not have permission to approve registrations.');
            }

            // Lock the contributor account to prevent concurrent approval.
            $contributor = DB::table('users')
                ->where('user_id', $userId)
                ->lockForUpdate()
                ->first();

            if (! $contributor) {
                throw ValidationException::withMessages([
                    'user_id' => 'The requested user account was not found.',
                ]);
            }

            // Ensure this is a contributor account awaiting approval.
            if (
                $contributor->account_status !== 'pending_approval'
                || $contributor->email_verified_at === null
                || ! $contributor->manual_approval_required
                || $contributor->registration_no !== null
                || $contributor->department_id !== null
            ) {
                throw ValidationException::withMessages([
                    'user_id' => 'This account is not an eligible trusted contributor awaiting approval.',
                ]);
            }

            // Retrieve the trusted contributor role.
            $role = DB::table('roles')
                ->where('role_key', 'trusted_contributor')
                ->first();

            if (! $role) {
                throw new RuntimeException(
                    'The trusted contributor role is not configured.'
                );
            }

            // Activate the account only after successful email verification.
            DB::table('users')
                ->where('user_id', $userId)
                ->update([
                    'account_status' => 'active',
                    'updated_at' => now(),
                ]);

            // Assign the trusted contributor role to the approved account.
            DB::table('user_roles')->insert([
                'user_id' => $userId,
                'role_id' => $role->role_id,
                'assigned_by' => $adminId,
            ]);

            // Record the approval action for security auditing.
            DB::table('security_events')->insert([
                'user_id' => $userId,
                'event_type' => 'trusted_contributor_approved',
                'outcome' => 'success',
                'metadata' => json_encode([
                    'approved_by' => $adminId,
                    'assigned_role' => 'trusted_contributor',
                ]),
                'occurred_at' => now(),
            ]);

            // Return safe information about the approved account.
            return [
                'user_id' => $userId,
                'account_status' => 'active',
                'role' => 'trusted_contributor',
            ];
        });
    }

       
     //Retrieve trusted contributors awaiting administrator approval.
     //Only email-verified contributor accounts are returned.
    public function getPendingContributors(): array
    {
        return DB::table('users')
            ->select([
                'user_id',
                'email',
                'first_name',
                'last_name',
                'display_name',
                'email_verified_at',
                'created_at',
            ])
            ->where('account_status', 'pending_approval')
            ->where('manual_approval_required', true)
            ->whereNotNull('email_verified_at')
            ->whereNull('registration_no')
            ->whereNull('department_id')
            ->orderBy('created_at')
            ->get()
            ->toArray();
    }
}
