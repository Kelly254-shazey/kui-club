<?php

namespace App\Services\Projects;

use App\Models\ContentItem;
use App\Models\Project;
use App\Models\ProjectComment;
use App\Models\User;
use App\Services\DatabaseActorContext;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;


class ProjectCommentService
{
    public function __construct(
       protected DatabaseActorContext $actorContext
    )
    {}

    public function create(
        User $user,
        Project $project,
        array $data
    ): ProjectComment {
        // Confirm that the project is publicly published.
        $isPublished = $project->contentItem()
            ->where('lifecycle_status', 'published')
            ->where('visibility', 'public')
            ->exists();

        if (! $isPublished) {
            throw ValidationException::withMessages([
                'project' => 'Comments can only be added to published public projects.',
            ]);
        }

        // If this is a reply, confirm the parent belongs to this project.
        if (! empty($data['parent_comment_id'])) {
            $parentExists = ProjectComment::query()
                ->where('content_id', $data['parent_comment_id'])
                ->where('project_id', $project->content_id)
                ->whereHas('contentItem', function ($query) {
                    $query->whereNull('deleted_at')
                        ->where('lifecycle_status', 'published');
                })
                ->exists();

            if (! $parentExists) {
                throw ValidationException::withMessages([
                    'parent_comment_id' => 'The parent comment does not belong to this project or is unavailable.',
                ]);
            }
        }

        
            $this->actorContext->set($user);

        try {
            // First create the parent content record.
            $comment = DB::transaction(function () use ($user, $project, $data) {
                $content = ContentItem::create([
                    'owner_id' => $user->user_id,
                    'content_type' => 'project_comment',
                    'lifecycle_status' => 'draft',
                    'visibility' => 'public',
                ]);

                return ProjectComment::create([
                    'content_id' => $content->content_id,
                    'project_id' => $project->content_id,
                    'parent_comment_id' => $data['parent_comment_id'] ?? null,
                    'body' => $data['body'],
                ]);
            });

            // Publish through the database's approved procedure.
            DB::select(
                'CALL sp_request_content_publication(?, ?)',
                [$comment->content_id, $user->user_id]
            );

            return $comment->load('contentItem', 'parent');
        } finally {
            $this->actorContext->clear();
        }
    }

    public function getProjectComments(int $projectId)
    {
        $project = Project::query()
            ->where('content_id', $projectId)
            ->whereHas('contentItem', function ($query) {
                $query->where('lifecycle_status', 'published')
                    ->where('visibility', 'public');
            })
            ->firstOrFail();

        return ProjectComment::query()
            ->where('project_id', $project->content_id)
            ->whereNull('parent_comment_id')
            ->whereHas('contentItem', function ($query) {
                $query->where('lifecycle_status', 'published');
            })
            ->with([
                'contentItem.owner',
                'replies' => function ($query) {
                    $query->whereHas('contentItem', function ($q) {
                        $q->whereNull('deleted_at')
                            ->where('lifecycle_status', 'published');
                    })->with('contentItem.owner');
                },
            ])
            ->orderBy('content_id')
            ->get();
    }

    public function update(
        User $user,
        int $projectId,
        int $commentId,
        string $body
    ): ProjectComment {
        $comment = ProjectComment::query()
            ->where('content_id', $commentId)
            ->where('project_id', $projectId)
            ->whereHas('contentItem', function ($query) use ($user) {
                $query->where('owner_id', $user->user_id)
                    ->where('lifecycle_status', 'published');
            })
            ->firstOrFail();

        $comment->update([
            'body' => $body,
            'edited_at' => now(),
        ]);

        return $comment->load('contentItem');
    }

    public function delete(User $user,int $projectId,int $commentId): void {
        $comment = ProjectComment::query()
            ->where('content_id', $commentId)
            ->where('project_id', $projectId)
            ->whereHas('contentItem', function ($query) use ($user) {
                $query->where('owner_id', $user->user_id)
                    ->where('lifecycle_status', 'published');
            })
            ->with('contentItem')
            ->firstOrFail();

        $comment->contentItem->delete();
    }
}
