<?php

namespace App\Http\Controllers\Api\V1\Groups;

use App\Http\Controllers\Controller;
use App\Http\Requests\Groups\StoreCodingGroupRequest;
use App\Services\Groups\GroupService;
use App\Http\Requests\Groups\UpdateCodingGroupRequest;
use Illuminate\Http\Request;


class GroupController extends Controller
{
    public function __construct(
        private GroupService $groupService
    ) {}

    public function index()
    {
        return response()->json([
            'message' => 'Coding groups retrieved successfully.',
            'data' => $this->groupService->discoverGroups(),
        ]);
    }

    public function show(int $groupId)
    {
        $details = $this->groupService->getPublicGroupDetails($groupId);

        return response()->json([
            'message' => 'Group details retrieved successfully.',
            'data' => $details,
        ]);
    }

    public function store(StoreCodingGroupRequest $request)
    {
        $result = $this->groupService->createGroup(
            $request->user(),
            $request->validated()
        );

        return response()->json([
            'message' => 'Coding group created successfully.',
            'data' => $result,
        ], 201);
    }

    public function update(UpdateCodingGroupRequest $request,
        int $groupId
    ) {
        $group = $this->groupService->updateGroup(
            $request->user(),
            $groupId,
            $request->validated()
        );

        return response()->json([
            'message' => 'Group updated successfully.',
            'data' => $group
        ]);
    }

    public function members(Request $request, int $groupId)
    {
        $members = $this->groupService->getGroupMembers(
            $request->user(),
            $groupId
        );

        return response()->json([
            'message' => 'Group members retrieved successfully.',
            'data' => $members
        ]);
    }

}
