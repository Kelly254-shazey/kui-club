<?php

namespace App\Http\Controllers\Api\V1\Projects;

use App\Http\Controllers\Controller;
use App\Http\Requests\Projects\StoreProjectMediaRequest;
use App\Http\Resources\ProjectMediaResource;
use App\Models\Project;
use App\Models\ProjectMedia;
use App\Services\Projects\ProjectMediaService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProjectMediaController extends Controller
{
    public function index(int $projectId, Request $request): JsonResponse
    {

        $user = $request->user();

        $project = Project::query()
            ->where('content_id', $projectId)
            ->whereHas('contentItem', function ($query) use ($user) {
                $query->where(function ($q) use ($user) {

                    // Publicly accessible projects.
                    $q->where(function ($public) {
                        $public->where('lifecycle_status', 'published')
                            ->where('visibility', 'public');
                    });

                    // Or projects owned by the authenticated user.
                    if ($user) {
                        $q->orWhere('owner_id', $user->user_id);
                    }
                });
            })
            ->first();

        if (! $project) {
            return ApiResponse::error('Project not found.', 404);
        }

        $media = $project->media()
            ->whereHas('attachment', function ($query) {
                $query->whereNull('deleted_at')
                    ->where('storage_status', 'available')
                    ->whereIn('scan_status', ['clean', 'not_required']);
            })
            ->with('attachment')
            ->orderBy('sort_order')
            ->orderBy('project_media_id')
            ->get();

        return ApiResponse::resource(
            ProjectMediaResource::collection($media),
            'Project media retrieved successfully.',
        );
    }

    public function store(
        StoreProjectMediaRequest $request,
        int $projectId,
        ProjectMediaService $mediaService
    ): JsonResponse {

        $user = $request->user();

        // Find the project and verify ownership.
        $project = Project::query()
            ->where('content_id', $projectId)
            ->whereHas('contentItem', function ($query) use ($user) {
                $query->where('owner_id', $user->user_id);
            })
            ->first();

        if (! $project) {
            return ApiResponse::error(
                'Project not found or you are not authorized to modify it.',
                404,
            );
        }

        // Upload project media.
        $media = $mediaService->upload(
            $user,
            $project,
            $request->validated()
        );

        return ApiResponse::resource(
            new ProjectMediaResource($media),
            'Project media uploaded successfully.',
            201,
        );
    }

    public function destroy(
        int $projectId,
        int $mediaId,
        Request $request,
        ProjectMediaService $mediaService
    ): JsonResponse {

        $user = $request->user();

        // Find the media only if the authenticated user owns its project.
        $media = ProjectMedia::query()
            ->where('project_media_id', $mediaId)
            ->where('project_id', $projectId)
            ->whereHas('project.contentItem', function ($query) use ($user) {
                $query->where('owner_id', $user->user_id);
            })
            ->with('attachment')
            ->first();

        if (! $media) {
            return ApiResponse::error(
                'Media not found or you are not authorized to delete it.',
                404,
            );
        }

        $mediaService->delete($media);

        return ApiResponse::success(null, 'Project media deleted successfully.');
    }
}
