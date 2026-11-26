<?php

namespace App\Http\Controllers\Api\V1\Projects;

use App\Http\Controllers\Controller;
use App\Http\Requests\Projects\StoreProjectRequest;
use App\Http\Requests\Projects\UpdateProjectRequest;
use App\Http\Requests\Projects\StoreProjectRatingRequest;
use App\Http\Resources\ProjectResource;
use App\Services\Projects\ProjectService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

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

        return response()->json([
            'message' => 'Project created successfully.',
            'data' => $project,
        ], 201);
    }

    public function index(Request $request): AnonymousResourceCollection
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:150'],
            'technology' => ['nullable', 'string', 'max:120'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        $projects = $this->projectService->listProjects($filters);

        return ProjectResource::collection($projects);
    }

    public function show(int $id)
    {
        $project = $this->projectService->findPublishedProject($id);

        if (! $project) {
            return response()->json([
                'message' => 'Project not found.',
            ], 404);
        }

        return new ProjectResource($project);
    }

    public function update(UpdateProjectRequest $request, int $id): JsonResponse
    {
        $project = $this->projectService->updateProject(
            $request->user(),
            $id,
            $request->validated()
        );

        if (! $project) {
            return response()->json([
                'message' => 'Project not found or you are not its owner.',
            ], 404);
        }

        return response()->json([
            'message' => 'Project updated successfully.',
            'data' => new ProjectResource($project),
        ]);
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
            return response()->json([
                'message' => 'Project not found or you are not authorized to delete it.',
            ], 404);
        }

        return response()->json([
            'message' => 'Project deleted successfully.',
        ]);
    }

        public function publish(Request $request,int $id,ProjectService $service
        ): JsonResponse {
        $result = $service->publishProject(
            $request->user(),
            $id
        );

        return response()->json([
            'message' => 'Project publication request processed successfully.',
            'data' => [
                'project_id' => $result['project']->content_id,
                'publication_status' => $result['publication']->publication_status ?? null,
            ],
        ]);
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

        return response()->json([
            'message' => 'Project rated successfully.',
            'data' => $result,
        ]);
    }

    public function ratings(
        int $id,
        ProjectService $service
    ): JsonResponse {
        $ratings = $service->getProjectRatings($id);

        return response()->json($ratings);
    }
}
