<?php

namespace App\Services;

use App\Models\ContentItem;
use App\Models\ProjectIdea;
use App\Models\Technology;
use App\Models\Skill;
use App\Models\User;
use App\Models\CollaborationRequest;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;
use Illuminate\Database\Eloquent\Builder;
use App\Models\IdeaCollaborator;
use App\Models\IdeaInvitation;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Validation\ValidationException;

class ProjectIdeaService
{
    public function __construct(
        protected DatabaseActorContext $actorContext
    ) {}

    public function createIdea(User $user, array $data): ProjectIdea
    {
        $this->actorContext->set($user);
        try {
            return DB::transaction(function () use ($user, $data) {

                // 1. Create the parent content record.
                $content = ContentItem::create([
                    'owner_id' => $user->user_id,
                    'content_type' => 'project_idea',
                    'lifecycle_status' => 'draft',
                    'visibility' => 'public',
                    'title_search' => $data['idea_title'],
                ]);

                // 2. Create the project idea.
                $idea = ProjectIdea::create([
                    'content_id' => $content->content_id,
                    'idea_title' => $data['idea_title'],
                    'problem_statement' => $data['problem_statement'],
                    'proposed_solution' => $data['proposed_solution'],
                    'description' => $data['description'] ?? null,
                    'collaboration_status' => 'open',
                    'desired_team_size' => $data['desired_team_size'] ?? null,
                ]);

                // Create or reuse skills and attach them.
                $skillSync = [];

                foreach ($data['skills'] ?? [] as $skillData) {
                    $name = trim($skillData['skill_name']);

                    $skill = Skill::where('skill_name', $name)->first();

                    if (!$skill) {
                        $slug = Str::slug($name) ?: 'skill';

                        $baseSlug = $slug;
                        $counter = 2;

                        while (Skill::where('skill_slug', $slug)->exists()) {
                            $slug = $baseSlug . '-' . $counter++;
                        }

                        $skill = Skill::create([
                            'skill_name' => $name,
                            'skill_slug' => $slug,
                            'is_active' => true,
                        ]);
                    }

                    $skillSync[$skill->skill_id] = [
                        'required_level' => $skillData['required_level'] ?? null,
                        'is_mandatory' => $skillData['is_mandatory'] ?? false,
                    ];
                }

                $idea->skills()->sync($skillSync);


                // 4. Create or reuse technologies and attach them.
                $technologyIds = [];

                foreach ($data['technologies'] ?? [] as $technologyName) {
                    $name = trim($technologyName);

                    $technology = Technology::where(
                        'technology_name',
                        $name
                    )->first();

                    if (!$technology) {
                        $slug = Str::slug($name) ?: 'technology';

                        $baseSlug = $slug;
                        $counter = 2;

                        while (Technology::where('technology_slug', $slug)->exists()) {
                            $slug = $baseSlug . '-' . $counter++;
                        }

                        $technology = Technology::create([
                            'technology_name' => $name,
                            'technology_slug' => $slug,
                            'is_active' => true,
                        ]);
                    }

                    $technologyIds[] = $technology->technology_id;
                }

                $idea->technologies()->sync($technologyIds);

                return $idea->load([
                    'contentItem',
                    'skills',
                    'technologies',
                ]);
            });
        } finally {
            $this->actorContext->clear();
        }
    }


    public function getIdeas(array $filters = [])
    {
        return ProjectIdea::query()
            ->with([
                'contentItem',
                'skills',
                'technologies',
            ])
            ->whereHas('contentItem', function (Builder $query) {
                $query->where('lifecycle_status', 'published')
                    ->where('visibility', 'public')
                    ->whereNull('deleted_at');
            })
            ->when($filters['search'] ?? null, function (Builder $query, $search) {
                $query->where(function (Builder $q) use ($search) {
                    $q->where('idea_title', 'LIKE', "%{$search}%")
                        ->orWhere('problem_statement', 'LIKE', "%{$search}%")
                        ->orWhere('proposed_solution', 'LIKE', "%{$search}%");
                });
            })
            ->when($filters['skill'] ?? null, function (Builder $query, $skill) {
                $query->whereHas('skills', function (Builder $q) use ($skill) {
                    $q->where('skills.skill_name', 'LIKE', "%{$skill}%");
                });
            })
            ->when($filters['technology'] ?? null, function (Builder $query, $technology) {
                $query->whereHas('technologies', function (Builder $q) use ($technology) {
                    $q->where('technologies.technology_name', 'LIKE', "%{$technology}%");
                });
            })
            ->latest('content_id')
            ->paginate(10);
    }


    public function getIdea(int $id): ?ProjectIdea
    {
        return ProjectIdea::query()
            ->with([
                'contentItem',
                'skills',
                'technologies',
                'collaborators.user:user_id,first_name',
            ])
            ->where('content_id', $id)
            ->whereHas('contentItem', function ($query) {
                $query->where('lifecycle_status', 'published')
                    ->where('visibility', 'public')
                    ->whereNull('deleted_at');
            })
            ->first();
    }

    public function publishIdea(User $user, int $id): ProjectIdea
    {
        $idea = ProjectIdea::with('contentItem')->find($id);

        if (!$idea) {
            abort(404, 'Project idea not found.');
        }

        // Establish the authenticated actor context.
        $this->actorContext->set($user);

        try {
            // The procedure manages its own database transaction.
            DB::select(
                'CALL sp_request_content_publication(?, ?)',
                [$idea->content_id, $user->user_id]
            );

            // Reload the updated publication status.
            return $idea->fresh()->load([
                'contentItem',
                'skills',
                'technologies',
            ]);
        } finally {
            $this->actorContext->clear();
        }
    }


    public function updateIdea(User $user, int $id, array $data): ProjectIdea
    {
        $idea = ProjectIdea::with('contentItem')->findOrFail($id);

        // Only the idea owner can edit it.
        if ($idea->contentItem->owner_id !== $user->user_id) {
            abort(403, 'You are not authorized to edit this idea.');
        }

        $this->actorContext->set($user);

        try {
            return DB::transaction(function () use ($idea, $data) {

                // Update the idea's basic information.
                $idea->fill([
                    'idea_title' => $data['idea_title'] ?? $idea->idea_title,
                    'problem_statement' => $data['problem_statement'] ?? $idea->problem_statement,
                    'proposed_solution' => $data['proposed_solution'] ?? $idea->proposed_solution,
                    'description' => array_key_exists('description', $data)
                        ? $data['description']
                        : $idea->description,
                    'desired_team_size' => array_key_exists('desired_team_size', $data)
                        ? $data['desired_team_size']
                        : $idea->desired_team_size,
                ]);

                $idea->save();

                // Keep the parent content search title synchronized.
                if (array_key_exists('idea_title', $data)) {
                    $idea->contentItem->update([
                        'title_search' => $data['idea_title'],
                    ]);
                }

                // Synchronize skills only when supplied.
                if (array_key_exists('skills', $data)) {
                    $skillSync = [];

                    foreach ($data['skills'] as $skillData) {
                        $name = trim($skillData['skill_name']);

                        $skill = $this->findOrCreateSkill($name);

                        $skillSync[$skill->skill_id] = [
                            'required_level' => $skillData['required_level'] ?? null,
                            'is_mandatory' => $skillData['is_mandatory'] ?? false,
                        ];
                    }

                    $idea->skills()->sync($skillSync);
                }

                // Synchronize technologies only when supplied.
                if (array_key_exists('technologies', $data)) {
                    $technologyIds = [];

                    foreach ($data['technologies'] as $name) {
                        $technology = $this->findOrCreateTechnology(trim($name));

                        $technologyIds[] = $technology->technology_id;
                    }

                    $idea->technologies()->sync($technologyIds);
                }

                return $idea->fresh()->load([
                    'contentItem',
                    'skills',
                    'technologies',
                ]);
            });
        } finally {
            $this->actorContext->clear();
        }
    }



private function findOrCreateSkill(string $name): Skill
{
    $existing = Skill::where('skill_name', $name)->first();

    if ($existing) {
        return $existing;
    }

    $baseSlug = Str::slug($name) ?: 'skill';
    $slug = $baseSlug;
    $counter = 2;

    while (Skill::where('skill_slug', $slug)->exists()) {
        $slug = $baseSlug . '-' . $counter++;
    }

    return Skill::create([
        'skill_name' => $name,
        'skill_slug' => $slug,
        'is_active' => true,
    ]);
}


    private function findOrCreateTechnology(string $name): Technology
    {
        $existing = Technology::where('technology_name', $name)->first();

        if ($existing) {
            return $existing;
        }

        $baseSlug = Str::slug($name) ?: 'technology';
        $slug = $baseSlug;
        $counter = 2;

        while (Technology::where('technology_slug', $slug)->exists()) {
            $slug = $baseSlug . '-' . $counter++;
        }

        return Technology::create([
            'technology_name' => $name,
            'technology_slug' => $slug,
            'is_active' => true,
        ]);
    }


    public function deleteIdea(User $user, int $id): void
    {
        $idea = ProjectIdea::with('contentItem')->findOrFail($id);

       
         // Only the idea owner can delete it.
        if ($idea->contentItem->owner_id !== $user->user_id) {
            abort(403, 'You are not authorized to delete this idea.');
        }

        $this->actorContext->set($user);

        try {
            // Preserve the record by soft-deleting its parent content item.
            $idea->contentItem->delete();
        } finally {
            $this->actorContext->clear();
        }
    }


    public function requestCollaboration(
        User $user,
        int $ideaId,
        ?string $message
    ): array {
        $this->actorContext->set($user);

        try {
            $result = DB::select(
                'CALL sp_request_idea_collaboration(?, ?, ?)',
                [
                    $ideaId,
                    $user->user_id,
                    $message,
                ]
            );

            return [
                'collaboration_request_id' => $result[0]->collaboration_request_id,
                'request_status' => $result[0]->request_status,
            ];
        } finally {
            $this->actorContext->clear();
        }
    }


    public function reviewCollaborationRequest(
        User $user,
        int $requestId,
        string $decision,
        ?string $collaboratorRole = null
    ): array {
        $this->actorContext->set($user);

        try {
            $result = DB::select(
                'CALL sp_review_idea_collaboration(?, ?, ?, ?)',
                [
                    $requestId,
                    $user->user_id,
                    $decision,
                    $collaboratorRole,
                ]
            );

            return [
                'collaboration_request_id' => $result[0]->collaboration_request_id,
                'decision' => $result[0]->decision,
            ];
        } finally {
            $this->actorContext->clear();
        }
    }


    public function getMyCollaborationRequests(User $user)
    {
        return CollaborationRequest::with([
            'idea.contentItem',
        ])
            ->where('requester_id', $user->user_id)
            ->latest('requested_at')
            ->paginate(10)
            ->through(function ($request) {
                return [
                    'collaboration_request_id' => $request->collaboration_request_id,
                    'idea' => [
                        'content_id' => $request->idea_id,
                        'idea_title' => $request->idea->idea_title,
                    ],
                    'status' => $request->status,
                    'request_message' => $request->request_message,
                    'requested_at' => $request->requested_at,
                    'responded_at' => $request->responded_at,
                ];
            });
    }


    public function getIncomingCollaborationRequests(User $user, int $ideaId)
    {
        $idea = ProjectIdea::with('contentItem')->findOrFail($ideaId);

        $isOwner = $idea->contentItem->owner_id === $user->user_id;
        $canReviewAny = $user->hasPermission('ideas.review_any');

        if (!$isOwner && !$canReviewAny) {
            abort(403, 'You are not authorized to view these collaboration requests.');
        }

        return CollaborationRequest::with([
            'requester:user_id,display_name',
        ])
            ->where('idea_id', $ideaId)
            ->latest('requested_at')
            ->paginate(10)
            ->through(function ($request) {
                return [
                    'collaboration_request_id' => $request->collaboration_request_id,
                    'requester' => [
                        'user_id' => $request->requester->user_id,
                        'display_name' => $request->requester->display_name,
                    ],
                    'request_message' => $request->request_message,
                    'status' => $request->status,
                    'requested_at' => $request->requested_at,
                    'responded_at' => $request->responded_at,
                ];
            });
    }



    public function respondToInvitation(
        User $user,
        int $invitationId,
        string $response
    ): array {
        $this->actorContext->set($user);

        try {
            $result = DB::select(
                'CALL sp_respond_to_idea_invitation(?, ?, ?)',
                [
                    $invitationId,
                    $user->user_id,
                    $response,
                ]
            );

            return [
                'invitation_id' => $result[0]->invitation_id,
                'response' => $result[0]->response,
            ];
        } finally {
            $this->actorContext->clear();
        }
    }

    public function sendInvitation(User $user, int $ideaId, array $data): array
    {
        return DB::transaction(function () use ($user, $ideaId, $data) {

            // Lock the idea's content record to prevent concurrent changes.
            $contentItem = ContentItem::query()
                ->where('content_id', $ideaId)
                ->lockForUpdate()
                ->firstOrFail();

            $idea = ProjectIdea::query()
                ->where('content_id', $ideaId)
                ->lockForUpdate()
                ->firstOrFail();

            // Only the idea owner can send invitations.
            if ((int) $contentItem->owner_id !== (int) $user->user_id) {
                throw new AuthorizationException(
                    'Only the idea owner can send invitations.'
                );
            }

            // Only published ideas can receive invitations.
            if (
                $contentItem->lifecycle_status !== 'published' ||
                $contentItem->deleted_at !== null
            ) {
                throw ValidationException::withMessages([
                    'idea' => ['This idea is not available for invitations.'],
                ]);
            }

            // Invitations are not allowed for paused or completed ideas.
            if (!in_array($idea->collaboration_status, ['open', 'in_progress'])) {
                throw ValidationException::withMessages([
                    'idea' => ['This idea is not accepting collaborators.'],
                ]);
            }

            $inviteeId = (int) $data['invited_user_id'];

            // The owner cannot invite themselves.
            if ($inviteeId === (int) $user->user_id) {
                throw ValidationException::withMessages([
                    'invited_user_id' => ['You cannot invite yourself.'],
                ]);
            }

            // Do not invite someone who is already an active collaborator.
            $alreadyCollaborating = IdeaCollaborator::query()
                ->where('idea_id', $ideaId)
                ->where('user_id', $inviteeId)
                ->where('status', 'active')
                ->exists();

            if ($alreadyCollaborating) {
                throw ValidationException::withMessages([
                    'invited_user_id' => ['This user is already a collaborator.'],
                ]);
            }

            // Prevent duplicate pending invitations.
            $pendingInvitation = IdeaInvitation::query()
                ->where('idea_id', $ideaId)
                ->where('invited_user_id', $inviteeId)
                ->where('status', 'pending')
                ->exists();

            if ($pendingInvitation) {
                throw ValidationException::withMessages([
                    'invited_user_id' => ['This user already has a pending invitation.'],
                ]);
            }

            $this->actorContext->set($user);

            try {
                $invitation = IdeaInvitation::create([
                    'idea_id' => $ideaId,
                    'invited_user_id' => $inviteeId,
                    'invited_by' => $user->user_id,
                    'invitation_message' => $data['invitation_message'] ?? null,
                    'status' => 'pending',
                ]);
            } finally {
                $this->actorContext->clear();
            }

            return [
                'invitation_id' => $invitation->invitation_id,
                'idea_id' => $invitation->idea_id,
                'invited_user_id' => $invitation->invited_user_id,
                'status' => $invitation->status,
            ];
        });
    }

    public function receivedInvitations(User $user)
    {
        return IdeaInvitation::query()
            ->where('invited_user_id', $user->user_id)
            ->with([
                'idea:content_id,idea_title,collaboration_status',
                'inviter:user_id,display_name',
            ])
            ->orderByDesc('invited_at')
            ->paginate(10);
    }

    public function sentInvitations(User $user)
    {
        return IdeaInvitation::query()
            ->where('invited_by', $user->user_id)
            ->with([
                'idea:content_id,idea_title,collaboration_status',
                'invitedUser:user_id,display_name',
            ])
            ->orderByDesc('invited_at')
            ->paginate(10);
    }

    public function revokeInvitation(User $user, int $invitationId): array
    {
        return DB::transaction(function () use ($user, $invitationId) {

            $invitation = IdeaInvitation::query()
                ->where('invitation_id', $invitationId)
                ->lockForUpdate()
                ->firstOrFail();

            // Only the person who sent the invitation can revoke it.
            if ((int) $invitation->invited_by !== (int) $user->user_id) {
                throw new AuthorizationException(
                    'You are not authorized to revoke this invitation.'
                );
            }

            // Only pending invitations can be revoked.
            if ($invitation->status !== 'pending') {
                throw ValidationException::withMessages([
                    'invitation' => [
                        'Only pending invitations can be revoked.'
                    ],
                ]);
            }

            $this->actorContext->set($user);

            try {
                $invitation->update([
                    'status' => 'revoked',
                    'responded_at' => now(),
                ]);
            } finally {
                $this->actorContext->clear();
            }

            return [
                'invitation_id' => $invitation->invitation_id,
                'status' => $invitation->status,
            ];
        });
    }
}
