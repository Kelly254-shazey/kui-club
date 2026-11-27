<?php

namespace App\Services\Groups;

use App\Models\User;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use App\Models\CodingGroup;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use App\Http\Requests\Groups\RemoveGroupMemberRequest;
use App\Http\Requests\Groups\AssignCoLeaderRequest;

class GroupService
{
    public function discoverGroups()
    {
        return DB::table('v_discoverable_coding_groups')
            ->orderByDesc('created_at')
            ->paginate(10);
    }

    public function createGroup(User $user, array $data): array
    {
        $result = DB::select(
            'CALL sp_create_coding_group(?, ?, ?, ?, ?, ?, ?)',
            [
                $user->user_id,
                $data['group_name'],
                $data['slug'],
                $data['objective'],
                $data['description'] ?? null,
                $data['team_size_limit'],
                $data['visibility'],
            ]
        );

        if (empty($result)) {
            throw new RuntimeException('Group creation returned no result.');
        }

        return [
            'group_id' => $result[0]->group_id,
            'status' => $result[0]->group_status,
        ];
    }

    public function requestToJoin(
        User $user,
        int $groupId,
        ?string $message = null
    ): array {
        $result = DB::select(
            'CALL sp_request_group_join(?, ?, ?)',
            [$groupId, $user->user_id, $message]
        );

        if (empty($result)) {
            throw new RuntimeException('Join request returned no result.');
        }

        return [
            'group_join_request_id' => $result[0]->group_join_request_id,
            'status' => $result[0]->request_status,
        ];
    }

    public function reviewJoinRequest(
        User $user,
        int $requestId,
        string $decision,
        ?string $note = null
    ): array {
        $result = DB::select(
            'CALL sp_review_group_join_request(?, ?, ?, ?)',
            [$requestId, $user->user_id, $decision, $note]
        );

        if (empty($result)) {
            throw new RuntimeException('Review request returned no result.');
        }

        return [
            'group_join_request_id' => $result[0]->group_join_request_id,
            'decision' => $result[0]->decision,
        ];
    }

    public function leaveGroup(User $user, int $groupId): array
    {
        $result = DB::select(
            'CALL sp_leave_group(?, ?)',
            [$groupId, $user->user_id]
        );

        if (empty($result)) {
            throw new RuntimeException('Leave group returned no result.');
        }

        return [
            'membership_status' => $result[0]->membership_status,
        ];
    }

    public function transferLeadership(
        User $user,
        int $groupId,
        int $newLeaderId
    ): array {
        $result = DB::select(
            'CALL sp_transfer_group_leadership(?, ?, ?)',
            [$groupId, $user->user_id, $newLeaderId]
        );

        if (empty($result)) {
            throw new RuntimeException('Leadership transfer returned no result.');
        }

        return [
            'group_id' => $result[0]->group_id,
            'new_leader_id' => $result[0]->new_leader_id,
        ];
    }

    public function updateGroup(
            User $user,
            int $groupId,
            array $data
        ): CodingGroup {

            return DB::transaction(function () use ($user, $groupId, $data) {

                $group = CodingGroup::where('group_id', $groupId)
                    ->lockForUpdate()
                    ->firstOrFail();

                $canManageAny = $user->hasPermission('groups.manage_any');

                $canManageOwn = $user->hasPermission('groups.manage_own')
                    && $group->leader_id == $user->user_id;

                if (!$canManageAny && !$canManageOwn) {
                    throw new AuthorizationException(
                        'You are not authorized to update this group.'
                    );
                }

                $group->fill($data);
                $group->save();

                return $group;
            });
        }

    public function getPublicGroupDetails(int $groupId): array
    {
        $group = DB::table('v_discoverable_coding_groups')
            ->where('group_id', $groupId)
            ->firstOrFail();

        $activity = DB::table('v_group_activity_summary')
            ->where('group_id', $groupId)
            ->first();

        $members = DB::table('v_active_group_members')
            ->where('group_id', $groupId)
            ->orderBy('joined_at')
            ->paginate(10);

        return [
            'group' => $group,
            'activity' => $activity,
            'members' => $members,
        ];
    }    

    public function getPendingJoinRequests(
        User $user,
        int $groupId
    ) {
        // Confirm the group exists.
        $group = DB::table('coding_groups')
            ->where('group_id', $groupId)
            ->first();

        if (!$group) {
            throw new ModelNotFoundException('Group not found.');
        }

        // Only the current leader or a platform administrator can view the queue.
        $isLeader = $group->leader_id == $user->user_id;
        $canManageAny = $user->hasPermission('groups.manage_any');

        if (!$isLeader && !$canManageAny) {
            throw new AuthorizationException(
                'You are not authorized to view these join requests.'
            );
        }

        return DB::table('v_group_join_request_queue')
            ->where('group_id', $groupId)
            ->orderBy('requested_at')
            ->paginate(10);
    }

    public function getGroupMembers(User $user, int $groupId)
    {
        $group = DB::table('coding_groups')
            ->where('group_id', $groupId)
            ->first();

        if (!$group) {
            throw new ModelNotFoundException('Group not found.');
        }

        // Check whether the user is an active member of this group.
        $isGroupMember = DB::table('group_members')
            ->where('group_id', $groupId)
            ->where('user_id', $user->user_id)
            ->where('status', 'active')
            ->exists();

        $canManageAny = $user->hasPermission('groups.manage_any');

        // Public groups are visible to all authenticated users.
        if ($group->visibility === 'members') {
            // Members-only groups require an active KUI membership.
            $hasActiveMembership = DB::table('memberships')
                ->where('user_id', $user->user_id)
                ->where('status', 'active')
                ->where('starts_at', '<=', now())
                ->where(function ($query) {
                    $query->whereNull('expires_at')
                        ->orWhere('expires_at', '>=', now());
                })
                ->exists();

            if (!$hasActiveMembership) {
                throw new AuthorizationException(
                    'An active KUI membership is required to view these members.'
                );
            }
        }

        if (
            $group->visibility === 'private'
            && !$isGroupMember
            && !$canManageAny
        ) {
            throw new AuthorizationException(
                'You are not allowed to view members of this private group.'
            );
        }

        return DB::table('v_active_group_members')
            ->where('group_id', $groupId)
            ->orderBy('joined_at')
            ->paginate(10);
    }


    public function removeMember(
        User $user,
        int $groupId,
        int $memberUserId
    ): array {
        return DB::transaction(function () use ($user, $groupId, $memberUserId) {

            $group = DB::table('coding_groups')
                ->where('group_id', $groupId)
                ->lockForUpdate()
                ->first();

            if (!$group) {
                throw new ModelNotFoundException('Group not found.');
            }

            $this->authorizeGroupManagement($user, $group);

            $member = DB::table('group_members')
                ->where('group_id', $groupId)
                ->where('user_id', $memberUserId)
                ->where('status', 'active')
                ->lockForUpdate()
                ->first();

            if (!$member) {
                throw new ModelNotFoundException(
                    'Active group member not found.'
                );
            }

            if ($member->member_role === 'leader') {
                throw new AuthorizationException(
                    'The group leader cannot be removed. Transfer leadership first.'
                );
            }

            DB::table('group_members')
                ->where('group_member_id', $member->group_member_id)
                ->update([
                    'status' => 'removed',
                    'left_at' => now(),
                ]);

            return [
                'group_id' => $groupId,
                'member_user_id' => $memberUserId,
                'membership_status' => 'removed',
            ];
        });
    }


    public function assignCoLeader(
        User $user,
        int $groupId,
        int $memberUserId
    ): array {
        return DB::transaction(function () use ($user, $groupId, $memberUserId) {

            $group = DB::table('coding_groups')
                ->where('group_id', $groupId)
                ->lockForUpdate()
                ->first();

            if (!$group) {
                throw new ModelNotFoundException('Group not found.');
            }

            $this->authorizeGroupManagement($user, $group);

            $member = DB::table('group_members')
                ->where('group_id', $groupId)
                ->where('user_id', $memberUserId)
                ->where('status', 'active')
                ->lockForUpdate()
                ->first();

            if (!$member) {
                throw new ModelNotFoundException(
                    'Active group member not found.'
                );
            }

            if ($member->member_role === 'leader') {
                throw new AuthorizationException(
                    'The current group leader cannot be assigned as co-leader.'
                );
            }

            if ($member->member_role === 'co_leader') {
                return [
                    'group_id' => $groupId,
                    'member_user_id' => $memberUserId,
                    'member_role' => 'co_leader',
                ];
            }

            DB::table('group_members')
                ->where('group_member_id', $member->group_member_id)
                ->update([
                    'member_role' => 'co_leader',
                ]);

            return [
                'group_id' => $groupId,
                'member_user_id' => $memberUserId,
                'member_role' => 'co_leader',
            ];
        });
    }


    private function authorizeGroupManagement(
        User $user,
        object $group
    ): void {
        $isLeader = (int) $group->leader_id === (int) $user->user_id;

        $canManageAny = $user->hasPermission('groups.manage_any');

        if (!$isLeader && !$canManageAny) {
            throw new AuthorizationException(
                'You are not authorized to manage this group.'
            );
        }
    }
}
