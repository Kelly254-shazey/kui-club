<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\AcademicResources\AcademicResourcesRequest;
use App\Models\AcademicResource;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use App\Http\Requests\AcademicResources\StoreAcademicResourceRequest;
use App\Services\AcademicResources\AcademicResourceService;
use App\Http\Requests\AcademicResources\UpdateAcademicResourceRequest;

class AcademicResourceController extends Controller
{
    private AcademicResourceService $service;

    public function __construct()
    {
        $this->service = new AcademicResourceService;
    }

    public function index(AcademicResourcesRequest $request): JsonResponse {
        $filters = $request->validated();

        $query = AcademicResource::query()
            ->with([
                'category:category_id,category_name,category_key',
                'courseUnit:course_unit_id,course_code,unit_name',
                'academicTerm:academic_term_id,term_name,academic_year',
            ])
            ->whereHas('contentItem', function ($query) {
                $query->where('lifecycle_status', 'published')
                    ->where('visibility', 'public');
            });

        // Search by title or description.
        if (!empty($filters['search'])) {
            $search = $filters['search'];

            $query->where(function ($query) use ($search) {
                $query->where('title', 'LIKE', "%{$search}%")
                    ->orWhere('description', 'LIKE', "%{$search}%");
            });
        }

        // Apply optional filters.
        $query->when(
            $filters['category_id'] ?? null,
            fn ($query, $value) =>
                $query->where('category_id', $value)
        );

        $query->when(
            $filters['course_unit_id'] ?? null,
            fn ($query, $value) =>
                $query->where('course_unit_id', $value)
        );

        $query->when(
            $filters['academic_term_id'] ?? null,
            fn ($query, $value) =>
                $query->where('academic_term_id', $value)
        );

        $query->when(
            $filters['resource_type'] ?? null,
            fn ($query, $value) =>
                $query->where('resource_type', $value)
        );

        $query->when(
            $filters['publication_year'] ?? null,
            fn ($query, $value) =>
                $query->where('publication_year', $value)
        );

        $resources = $query
            ->orderByDesc('content_id')
            ->paginate($filters['per_page'] ?? 15);

        return response()->json([
            'message' => 'Academic resources retrieved successfully.',
            'data' => $resources,
        ]);
    }


    public function show(int $contentId): JsonResponse
        {
            $resource = AcademicResource::query()
                ->with([
                    'category:category_id,category_name,category_key',
                    'courseUnit:course_unit_id,course_code,unit_name',
                    'academicTerm:academic_term_id,term_name,academic_year,starts_on,ends_on',

                    'versions' => function ($query) {
                        $query->orderByDesc('version_no');
                    },

                    'versions.attachment' => function ($query) {
                        $query->select([
                            'attachment_id',
                            'original_filename',
                            'mime_type',
                            'file_extension',
                            'byte_size',
                            'media_role',
                            'scan_status',
                            'storage_status',
                            'is_primary',
                            'sort_order',
                        ]);
                    },
                ])
                ->whereHas('contentItem', function (Builder $query) {
                    $query->where('lifecycle_status', 'published')
                        ->where('visibility', 'public');
                })
                ->findOrFail($contentId);

            $versions = $resource->versions
                ->map(function ($version) {
                    $attachment = $version->attachment;

                    // Only expose attachments that are available and clean.
                    if (
                        $attachment &&
                        (
                            $attachment->scan_status !== 'clean' ||
                            $attachment->storage_status !== 'available'
                        )
                    ) {
                        $attachment = null;
                    }

                    return [
                        'version_id' => $version->resource_version_id,
                        'version_no' => $version->version_no,
                        'change_summary' => $version->change_summary,
                        'external_url' => $version->external_url,
                        'created_at' => $version->created_at,
                        'attachment' => $attachment,
                    ];
                });

            return response()->json([
                'message' => 'Academic resource retrieved successfully.',
                'data' => [
                    'content_id' => $resource->content_id,
                    'title' => $resource->title,
                    'description' => $resource->description,
                    'resource_type' => $resource->resource_type,
                    'publication_year' => $resource->publication_year,
                    'sharing_policy' => $resource->sharing_policy,
                    'copyright_note' => $resource->copyright_note,

                    'category' => $resource->category,
                    'course_unit' => $resource->courseUnit,
                    'academic_term' => $resource->academicTerm,

                    'versions' => $versions,
                ],
            ]);
        }

    
    public function store(
        StoreAcademicResourceRequest $request,
        AcademicResourceService $service
    ): JsonResponse {

        $result = $service->create(
            $request->validated(),
            $request->user(),
            $request->ip()
        );

        return response()->json([
            'message' => 'Academic resource created successfully.',
            'publication_status' => $result['publication_status'],
            'data' => $result['resource'],
        ], 201);
    }

    public function update(UpdateAcademicResourceRequest $request,int $contentId) 
    {
        
        $resource = $this->service->update(
            $contentId,
            $request->validated(),
            $request->user(),
            $request->ip()
        );

        return response()->json([
            'message' => 'Academic resource updated successfully.',
            'data' => $resource,
        ]);
    }

    public function destroy(int $contentId)
    {
        $result = $this->service->delete(
            $contentId,
            request()->user(),
            request()->ip()
        );

        return response()->json([
            'message' => 'Academic resource deleted successfully.',
            'data' => $result,
        ]);
    }

    public function download(int $contentId, int $attachmentId)
    {
        $result = $this->service->download(
            $contentId,
            $attachmentId
        );

        $attachment = $result['attachment'];
        $disk = $result['disk'];

        return $disk->download(
            $attachment->storage_key,
            $attachment->original_filename,
            [
                'Content-Type' => $attachment->mime_type,
            ]
        );
    }
}
