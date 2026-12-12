<?php

namespace App\Http\Controllers\Api\V1\Groups;

use App\Http\Controllers\Controller;
use App\Http\Requests\Groups\StoreCodingGroupRequest;
use App\Http\Requests\Groups\UpdateCodingGroupRequest;
use App\Services\Groups\GroupService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;

class GroupController extends Controller
{
    public function __construct(
        private GroupService $groupService
    ) {}

    public function index()
    {
        return ApiResponse::paginatedPaginator(
            $this->groupService->discoverGroups(),
            'Coding groups retrieved successfully.',
        );
    }

    public function show(int $groupId)
    {
        $details = $this->groupService->getPublicGroupDetails($groupId);

        return ApiResponse::success($details, 'Group details retrieved successfully.');
    }

    public function store(StoreCodingGroupRequest $request)
    {
        $result = $this->groupService->createGroup(
            $request->user(),
            $request->validated()
        );

        return ApiResponse::success($result, 'Coding group created successfully.', 201);
    }

    public function update(UpdateCodingGroupRequest $request,
        int $groupId
    ) {
        $group = $this->groupService->updateGroup(
            $request->user(),
            $groupId,
            $request->validated()
        );

        return ApiResponse::success($group, 'Group updated successfully.');
    }

    public function members(Request $request, int $groupId)
    {
        $members = $this->groupService->getGroupMembers(
            $request->user(),
            $groupId
        );

        return ApiResponse::paginatedPaginator(
            $members,
            'Group members retrieved successfully.',
        );
    }
}
