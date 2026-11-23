<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreProjectIdeaRequest;
use App\Services\ProjectIdeaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use App\Http\Requests\UpdateProjectIdeaRequest;
use App\Http\Requests\StoreCollaborationRequest;
use App\Http\Requests\ReviewCollaborationRequest;
use App\Http\Requests\RespondToIdeaInvitationRequest;
use App\Http\Requests\StoreIdeaInvitationRequest;
use App\Models\User;
use App\Models\IdeaInvitation;
use Illuminate\Support\Facades\DB;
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

        return response()->json([
            'message' => 'Project idea created successfully.',
            'data' => $idea,
        ], 201);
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

        return response()->json([
            'message' => 'Project ideas retrieved successfully.',
            'data' => $ideas,
        ]);
    }

    public function show(int $id): JsonResponse
    {
        $idea = $this->projectIdeaService->getIdea($id);

        if (!$idea) {
            return response()->json([
                'message' => 'Project idea not found.',
            ], 404);
        }

        return response()->json([
            'message' => 'Project idea retrieved successfully.',
            'data' => $idea,
        ]);
    }

    public function publish(int $id): JsonResponse
    {
        $idea = $this->projectIdeaService->publishIdea(
            request()->user(),
            $id
        );

        return response()->json([
            'message' => 'Project idea published successfully.',
            'data' => $idea,
        ]);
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

        return response()->json([
            'message' => 'Project idea updated successfully.',
            'data' => $idea,
        ]);
    }

    public function destroy(int $id): JsonResponse
    {
        $this->projectIdeaService->deleteIdea(
            request()->user(),
            $id
        );

        return response()->json([
            'message' => 'Project idea deleted successfully.',
        ]);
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

        return response()->json([
            'message' => 'Collaboration request submitted successfully.',
            'data' => $result,
        ], 201);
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

        return response()->json([
            'message' => 'Collaboration request reviewed successfully.',
            'data' => $result,
        ]);
    }

    //requester 
    public function myCollaborationRequests(Request $request): JsonResponse
    {
        $requests = $this->projectIdeaService
            ->getMyCollaborationRequests($request->user());

        return response()->json([
            'message' => 'Your collaboration requests retrieved successfully.',
            'data' => $requests,
        ]);
    }


    //idea owner
    public function incomingCollaborationRequests(
        Request $request,
        int $id
    ): JsonResponse {
        $requests = $this->projectIdeaService
            ->getIncomingCollaborationRequests($request->user(), $id);

        return response()->json([
            'message' => 'Incoming collaboration requests retrieved successfully.',
            'data' => $requests,
        ]);
    }
    
    public function sendInvitation(StoreIdeaInvitationRequest $request,
    int $id) {
        $invitation = $this->projectIdeaService->sendInvitation(
            $request->user(),
            $id,
            $request->validated()
        );

        return response()->json([
            'message' => 'Invitation sent successfully.',
            'data' => $invitation,
        ], 201);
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

        return response()->json([
            'message' => 'Invitation response submitted successfully.',
            'data' => $result,
        ]);
    }

  
    public function receivedInvitations(Request $request)
    {
        $invitations = $this->projectIdeaService->receivedInvitations(
            $request->user()
        );

        return response()->json([
            'message' => 'Received invitations retrieved successfully.',
            'data' => $invitations,
        ]);
    }

    public function sentInvitations(Request $request)
    {
        $invitations = $this->projectIdeaService->sentInvitations(
            $request->user()
        );

        return response()->json([
            'message' => 'Sent invitations retrieved successfully.',
            'data' => $invitations,
        ]);
    }

    public function revokeInvitation(Request $request, int $id)
    {
        $result = $this->projectIdeaService->revokeInvitation(
            $request->user(),
            $id
        );

        return response()->json([
            'message' => 'Invitation revoked successfully.',
            'data' => $result,
        ]);
    }
}

