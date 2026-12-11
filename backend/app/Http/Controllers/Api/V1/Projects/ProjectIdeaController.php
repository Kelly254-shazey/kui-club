<?php

namespace App\Http\Controllers\Api\V1\Projects;

use App\Http\Controllers\Controller;
use App\Http\Requests\Projects\RespondToIdeaInvitationRequest;
use App\Http\Requests\Projects\ReviewCollaborationRequest;
use App\Http\Requests\Projects\StoreCollaborationRequest;
use App\Http\Requests\Projects\StoreIdeaInvitationRequest;
use App\Http\Requests\Projects\StoreProjectIdeaRequest;
use App\Http\Requests\Projects\UpdateProjectIdeaRequest;
use App\Services\Projects\ProjectIdeaService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProjectIdeaController extends Controller
{
    public function __construct(
        protected ProjectIdeaService $projectIdeaService
    ) {}

    /**
     * Store a new project idea.
     */
    public function store(StoreProjectIdeaRequest $request): JsonResponse
    {
        $idea = $this->projectIdeaService->createIdea(
            $request->user(),
            $request->validated()
        );

        return ApiResponse::success($idea, 'Project idea created successfully.', 201);
    }

    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:200'],
            'skill' => ['nullable', 'string', 'max:100'],
            'technology' => ['nullable', 'string', 'max:100'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $ideas = $this->projectIdeaService->getIdeas($filters);

        return ApiResponse::paginatedPaginator(
            $ideas,
            'Project ideas retrieved successfully.',
        );
    }

    public function show(int $id): JsonResponse
    {
        $idea = $this->projectIdeaService->getIdea($id);

        if (! $idea) {
            return ApiResponse::error('Project idea not found.', 404);
        }

        return ApiResponse::success($idea, 'Project idea retrieved successfully.');
    }

    public function publish(int $id): JsonResponse
    {
        $idea = $this->projectIdeaService->publishIdea(
            request()->user(),
            $id
        );

        return ApiResponse::success($idea, 'Project idea published successfully.');
    }

    public function update(
        UpdateProjectIdeaRequest $request,
        int $id
    ): JsonResponse {
        $idea = $this->projectIdeaService->updateIdea(
            $request->user(),
            $id,
            $request->validated()
        );

        return ApiResponse::success($idea, 'Project idea updated successfully.');
    }

    public function destroy(int $id): JsonResponse
    {
        $this->projectIdeaService->deleteIdea(
            request()->user(),
            $id
        );

        return ApiResponse::success(null, 'Project idea deleted successfully.');
    }

    public function requestCollaboration(
        StoreCollaborationRequest $request,
        int $id
    ): JsonResponse {
        $result = $this->projectIdeaService->requestCollaboration(
            $request->user(),
            $id,
            $request->validated()['request_message'] ?? null
        );

        return ApiResponse::success(
            $result,
            'Collaboration request submitted successfully.',
            201,
        );
    }

    public function reviewCollaborationRequest(
        ReviewCollaborationRequest $request,
        int $id
    ): JsonResponse {
        $result = $this->projectIdeaService->reviewCollaborationRequest(
            $request->user(),
            $id,
            $request->validated()['decision'],
            $request->validated()['collaborator_role'] ?? null
        );

        return ApiResponse::success($result, 'Collaboration request reviewed successfully.');
    }

    // requester
    public function myCollaborationRequests(Request $request): JsonResponse
    {
        $requests = $this->projectIdeaService
            ->getMyCollaborationRequests($request->user());

        return ApiResponse::success(
            $requests,
            'Your collaboration requests retrieved successfully.',
        );
    }

    // idea owner
    public function incomingCollaborationRequests(
        Request $request,
        int $id
    ): JsonResponse {
        $requests = $this->projectIdeaService
            ->getIncomingCollaborationRequests($request->user(), $id);

        return ApiResponse::success(
            $requests,
            'Incoming collaboration requests retrieved successfully.',
        );
    }

    public function sendInvitation(StoreIdeaInvitationRequest $request,
        int $id)
    {
        $invitation = $this->projectIdeaService->sendInvitation(
            $request->user(),
            $id,
            $request->validated()
        );

        return ApiResponse::success($invitation, 'Invitation sent successfully.', 201);
    }

    public function respondToInvitation(
        RespondToIdeaInvitationRequest $request,
        int $id
    ): JsonResponse {
        $result = $this->projectIdeaService->respondToInvitation(
            $request->user(),
            $id,
            $request->validated()['response']
        );

        return ApiResponse::success($result, 'Invitation response submitted successfully.');
    }
}
