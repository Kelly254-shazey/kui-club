<?php

namespace App\Http\Controllers\Api\V1\Projects;

use App\Http\Controllers\Controller;
use App\Http\Requests\Projects\StoreProjectRatingRequest;
use App\Http\Requests\Projects\StoreProjectRequest;
use App\Http\Requests\Projects\UpdateProjectRequest;
use App\Http\Resources\ProjectResource;
use App\Services\Projects\ProjectService;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProjectController extends Controller
{
    public function __construct(
        private ProjectService $projectService
    ) {}

    public function store(StoreProjectRequest $request): JsonResponse
    {
        $project = $this->projectService->createProject(
            $request->user(),
            $request->validated()
        );

        return ApiResponse::success($project, 'Project created successfully.', 201);
    }

    public function index(Request $request): JsonResponse
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:150'],
            'technology' => ['nullable', 'string', 'max:120'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $projects = $this->projectService->listProjects($filters);

        return ApiResponse::resource(
            ProjectResource::collection($projects),
            'Projects retrieved successfully.',
        );
    }

    public function show(int $id)
    {
        $project = $this->projectService->findPublishedProject($id);

        if (! $project) {
            return ApiResponse::error('Project not found.', 404);
        }

        return ApiResponse::resource(
            new ProjectResource($project),
            'Project retrieved successfully.',
        );
    }

    public function update(UpdateProjectRequest $request, int $id): JsonResponse
    {
        $project = $this->projectService->updateProject(
            $request->user(),
            $id,
            $request->validated()
        );

        if (! $project) {
            return ApiResponse::error('Project not found or you are not its owner.', 404);
        }

        return ApiResponse::resource(
            new ProjectResource($project),
            'Project updated successfully.',
        );
    }

    public function destroy(
        int $id,
        ProjectService $projectService,
        Request $request
    ): JsonResponse {
        $deleted = $projectService->deleteProject(
            $request->user(),
            $id
        );

        if (! $deleted) {
            return ApiResponse::error('Project not found or you are not authorized to delete it.', 404);
        }

        return ApiResponse::success(null, 'Project deleted successfully.');
    }

    public function publish(Request $request, int $id, ProjectService $service
    ): JsonResponse {
        $result = $service->publishProject(
            $request->user(),
            $id
        );

        return ApiResponse::success(
            [
                'project_id' => $result['project']->content_id,
                'publication_status' => $result['publication']->publication_status ?? null,
            ],
            'Project publication request processed successfully.',
        );
    }

    public function rate(
        StoreProjectRatingRequest $request,
        int $id,
        ProjectService $service
    ): JsonResponse {
        $result = $service->rateProject(
            $request->user(),
            $id,
            $request->validated()
        );

        return ApiResponse::success($result, 'Project rated successfully.');
    }

    public function ratings(
        int $id,
        ProjectService $service
    ): JsonResponse {
        $ratings = $service->getProjectRatings($id);

        return ApiResponse::success($ratings, 'Project ratings retrieved successfully.');
    }
}
