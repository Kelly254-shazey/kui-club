<?php

namespace App\Http\Controllers\Api\V1\Groups;

use App\Http\Controllers\Controller;
use App\Http\Requests\Groups\AssignCoLeaderRequest;
use App\Http\Requests\Groups\RemoveGroupMemberRequest;
use App\Http\Requests\Groups\ReviewGroupJoinRequest;
use App\Http\Requests\Groups\StoreGroupJoinRequest;
use App\Http\Requests\Groups\TransferGroupLeadershipRequest;
use App\Services\Groups\GroupService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;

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

        return ApiResponse::success($result, 'Group join request submitted successfully.', 201);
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

        return ApiResponse::success($result, 'Group join request reviewed successfully.');
    }

    public function leaveGroup(Request $request, int $groupId)
    {
        $result = $this->groupService->leaveGroup(
            $request->user(),
            $groupId
        );

        return ApiResponse::success($result, 'You have left the group successfully.');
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

        return ApiResponse::success($result, 'Group leadership transferred successfully.');
    }

    public function pendingRequests(Request $request, int $groupId)
    {
        $requests = $this->groupService->getPendingJoinRequests(
            $request->user(),
            $groupId
        );

        return ApiResponse::success($requests, 'Pending join requests retrieved successfully.');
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

        return ApiResponse::success($result, 'Group member removed successfully.');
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

        return ApiResponse::success($result, 'Co-leader assigned successfully.');
    }
}
