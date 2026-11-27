<?php

namespace App\Http\Controllers\Api\V1\Groups;

use App\Http\Controllers\Controller;
use App\Http\Requests\Groups\StoreGroupJoinRequest;
use App\Http\Requests\Groups\ReviewGroupJoinRequest;
use App\Http\Requests\Groups\TransferGroupLeadershipRequest;
use App\Services\Groups\GroupService;
use Illuminate\Http\Request;
use App\Http\Requests\Groups\RemoveGroupMemberRequest;
use App\Http\Requests\Groups\AssignCoLeaderRequest;

class GroupMembershipController extends Controller
{
    public function __construct(
        private GroupService $groupService
    ) {}

    public function requestToJoin(
        StoreGroupJoinRequest $request,
        int $groupId
    ) {
        $result = $this->groupService->requestToJoin(
            $request->user(),
            $groupId,
            $request->validated()['message'] ?? null
        );

        return response()->json([
            'message' => 'Group join request submitted successfully.',
            'data' => $result,
        ], 201);
    }

    public function reviewRequest(
        ReviewGroupJoinRequest $request,
        int $requestId
    ) {
        $data = $request->validated();

        $result = $this->groupService->reviewJoinRequest(
            $request->user(),
            $requestId,
            $data['decision'],
            $data['note'] ?? null
        );

        return response()->json([
            'message' => 'Group join request reviewed successfully.',
            'data' => $result,
        ]);
    }

    public function leaveGroup(Request $request, int $groupId)
    {
        $result = $this->groupService->leaveGroup(
            $request->user(),
            $groupId
        );

        return response()->json([
            'message' => 'You have left the group successfully.',
            'data' => $result,
        ]);
    }

    public function transferLeadership(
        TransferGroupLeadershipRequest $request,
        int $groupId
    ) {
        $result = $this->groupService->transferLeadership(
            $request->user(),
            $groupId,
            $request->validated()['new_leader_id']
        );

        return response()->json([
            'message' => 'Group leadership transferred successfully.',
            'data' => $result,
        ]);
    }

    public function pendingRequests(Request $request,int $groupId) {
        $requests = $this->groupService->getPendingJoinRequests(
            $request->user(),
            $groupId
        );

        return response()->json([
            'message' => 'Pending join requests retrieved successfully.',
            'data' => $requests,
        ]);
    }

    public function removeMember(
        RemoveGroupMemberRequest $request,
        int $groupId
    ) {
        $result = $this->groupService->removeMember(
            $request->user(),
            $groupId,
            $request->validated()['member_user_id']
        );

        return response()->json([
            'message' => 'Group member removed successfully.',
            'data' => $result,
        ]);
    }

    public function assignCoLeader(
        AssignCoLeaderRequest $request,
        int $groupId
    ) {
        $result = $this->groupService->assignCoLeader(
            $request->user(),
            $groupId,
            $request->validated()['member_user_id']
        );

        return response()->json([
            'message' => 'Co-leader assigned successfully.',
            'data' => $result,
        ]);
    }
}
