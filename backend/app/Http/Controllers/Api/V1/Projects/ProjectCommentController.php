<?php

namespace App\Http\Controllers\Api\V1\Projects;

use App\Http\Controllers\Controller;
use App\Http\Requests\Projects\StoreProjectCommentRequest;
use App\Http\Requests\Projects\UpdateProjectCommentRequest;
use App\Models\Project;
use App\Services\Projects\ProjectCommentService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProjectCommentController extends Controller
{
    // get project comments
    public function index(
        int $projectId,
        ProjectCommentService $service
    ): JsonResponse {
        $comments = $service->getProjectComments($projectId);

        return ApiResponse::success(
            $comments->map(function ($comment) {
                return [
                    'comment_id' => $comment->content_id,
                    'body' => $comment->contentItem?->deleted_at
                        ? 'This comment was deleted.'
                        : $comment->body,
                    'created_at' => $comment->contentItem?->created_at,
                    'commenter' => $comment->contentItem?->deleted_at
                        ? 'Deleted user'
                        : $comment->contentItem->owner->first_name,
                    'replies' => $comment->replies->map(function ($reply) {
                        return [
                            'comment_id' => $reply->content_id,
                            'parent_comment_id' => $reply->parent_comment_id,
                            'body' => $reply->body,
                            'created_at' => $reply->contentItem?->created_at,
                            'commenter' => $reply->contentItem?->owner?->display_name,
                        ];
                    }),
                ];
            }),
            'Project comments retrieved successfully.',
        );
    }

    public function store(
        StoreProjectCommentRequest $request,
        int $projectId,
        ProjectCommentService $service
    ): JsonResponse {
        // Find the project or return 404.
        $project = Project::findOrFail($projectId);

        // Create and publish the comment through the service.
        $comment = $service->create(
            $request->user(),
            $project,
            $request->validated()
        );

        return ApiResponse::success(
            [
                'comment_id' => $comment->content_id,
                'project_id' => $comment->project_id,
                'parent_comment_id' => $comment->parent_comment_id,
                'body' => $comment->body,
                'created_at' => $comment->contentItem?->created_at?->toISOString(),
            ],
            'Comment added successfully.',
            201,
        );
    }

    public function update(
        UpdateProjectCommentRequest $request,
        int $projectId,
        int $commentId,
        ProjectCommentService $service
    ): JsonResponse {
        $comment = $service->update(
            $request->user(),
            $projectId,
            $commentId,
            $request->validated()['body']
        );

        return ApiResponse::success(
            [
                'comment_id' => $comment->content_id,
                'body' => $comment->body,
                'edited_at' => $comment->edited_at,
            ],
            'Comment updated successfully.',
        );
    }

    public function destroy(
        Request $request,
        int $projectId,
        int $commentId,
        ProjectCommentService $service
    ): JsonResponse {
        $service->delete(
            $request->user(),
            $projectId,
            $commentId
        );

        return ApiResponse::success(null, 'Comment deleted successfully.');
    }
}
