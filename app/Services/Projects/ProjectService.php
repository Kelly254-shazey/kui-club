<?php

namespace App\Services\Projects;

use App\Models\ContentAttachment;
use App\Models\ContentItem;
use App\Models\Project;
use App\Models\Technology;
use App\Models\User;
use App\Services\CloudinaryStorageService;
use App\Services\DatabaseActorContext;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class ProjectService
{
    public function createProject(User $user, array $data): Project
    {
        return DB::transaction(function () use ($user, $data) {

            $actorContext = new DatabaseActorContext;

            $actorContext->set($user);

            try {
                $content = ContentItem::create([
                    'owner_id' => $user->user_id,
                    'content_type' => 'project',
                    'lifecycle_status' => 'draft',
                    'visibility' => 'public',
                    'title_search' => $data['project_title'],
                ]);

                $project = Project::create([
                    'content_id' => $content->content_id,
                    'project_title' => $data['project_title'],
                    'short_description' => $data['short_description'] ?? null,
                    'full_description' => $data['full_description'] ?? null,
                    'source_code_url' => $data['source_code_url'] ?? null,
                    'demonstration_url' => $data['demonstration_url'] ?? null,
                    'collaboration_open' => $data['collaboration_open'] ?? false,
                    'seeking_testers' => $data['seeking_testers'] ?? false,
                    'project_status' => 'showcase',
                ]);

                if (! empty($data['technologies'])) {
                    $technologyIds = $this->resolveTechnologies($data['technologies']);
                    $project->technologies()->sync($technologyIds);
                }

                return $project->load('contentItem');

            } finally {
                $actorContext->clear();
            }
        });
    }

    public function listProjects(array $filters = []): LengthAwarePaginator
    {
        return Project::query()
            ->whereHas('contentItem', function ($query) {
                $query->where('lifecycle_status', 'published')
                    ->where('visibility', 'public');
            })
            ->with([
                'contentItem.owner',
                'technologies',
            ])
            ->when($filters['search'] ?? null, function ($query, $search) {
                $query->where(function ($q) use ($search) {
                    $q->where('project_title', 'LIKE', "%{$search}%")
                        ->orWhere('short_description', 'LIKE', "%{$search}%");
                });
            })
            ->when($filters['technology'] ?? null, function ($query, $slug) {
                $query->whereHas('technologies', function ($q) use ($slug) {
                    $q->where('technology_slug', $slug);
                });
            })
            ->latest('content_id')
            ->paginate($filters['per_page'] ?? 12)
            ->withQueryString();
    }

    public function findPublishedProject(int $id): ?Project
    {
        return Project::query()
            ->where('content_id', $id)
            ->whereHas('contentItem', function ($query) {
                $query->where('lifecycle_status', 'published')
                    ->where('visibility', 'public');
            })
            ->with([
                'contentItem.owner',
                'technologies',
                'media' => fn ($query) => $query->whereHas('attachment', function ($attachment) {
                    $attachment->whereNull('deleted_at')
                        ->where('storage_status', 'available')
                        ->where('scan_status', 'clean');
                })->with('attachment'),
            ])
            ->first();
    }

    public function updateProject(User $user, int $id, array $data): ?Project
    {

        return DB::transaction(function () use ($user, $id, $data) {

            $project = Project::query()
                ->where('content_id', $id)
                ->whereHas('contentItem', function ($query) use ($user) {
                    $query->where('owner_id', $user->user_id);
                })
                ->lockForUpdate()
                ->first();

            if (! $project) {
                return null;
            }

            // Extract technologies before updating project fields.
            $technologiesProvided = array_key_exists(
                'technologies',
                $data
            );

            $technologyNames = $data['technologies'] ?? [];

            unset($data['technologies']);

            $project->update($data);

            // Keep the shared content title synchronized.
            if (isset($data['project_title'])) {
                $project->contentItem->update([
                    'title_search' => $data['project_title'],
                ]);
            }

            // Synchronize technologies only when supplied.
            if ($technologiesProvided) {

                $technologyIds = $this->resolveTechnologies(
                    $technologyNames
                );

                $project->technologies()->sync($technologyIds);
            }

            return $project->load([
                'contentItem.owner',
                'technologies',
            ]);
        });
    }

    public function deleteProject(User $user, int $id): bool
    {
        // Find the project and verify ownership.
        $project = Project::query()
            ->where('content_id', $id)
            ->whereHas('contentItem', function ($query) use ($user) {
                $query->where('owner_id', $user->user_id);
            })
            ->with('contentItem')
            ->first();

        if (! $project) {
            return false;
        }

        $attachments = ContentAttachment::query()
            ->where('content_id', $project->content_id)
            ->whereNull('deleted_at')
            ->get();

        // Delete files from external storage first.
        foreach ($attachments as $attachment) {
            if ($attachment->storage_status === 'deleted') {
                continue;
            }

            if ($attachment->storage_provider !== 'cloudinary') {
                throw new RuntimeException(
                    'Unsupported storage provider: '.$attachment->storage_provider
                );
            }

            if (! $attachment->file_extension) {
                throw new RuntimeException(
                    'Attachment file extension is missing.'
                );
            }

            app(CloudinaryStorageService::class)->delete(
                $attachment->storage_key,
                $attachment->file_extension
            );
        }

        // Update database records after storage deletion succeeds.
        $actorContext = app(DatabaseActorContext::class);
        $actorContext->set($user);

        try {
            DB::transaction(function () use ($project, $attachments) {
                foreach ($attachments as $attachment) {
                    $attachment->update([
                        'storage_status' => 'deleted',
                        'deleted_at' => now(),
                    ]);
                }

                // Soft-delete the parent content item.
                $project->contentItem->delete();
            });
        } finally {
            $actorContext->clear();
        }

        return true;
    }

    private function resolveTechnologies(array $names): array
    {
        $technologyIds = [];

        foreach ($names as $name) {

            $name = preg_replace('/\s+/', ' ', trim($name));

            $technology = Technology::where(
                'technology_name',
                $name
            )->first();

            if (! $technology) {

                $baseSlug = Str::slug($name);
                $slug = $baseSlug;
                $counter = 1;

                // Avoid duplicate slugs.
                while (Technology::where(
                    'technology_slug',
                    $slug
                )->exists()) {
                    $counter++;
                    $slug = $baseSlug.'-'.$counter;
                }

                // Create a new technology.
                $technology = Technology::create([
                    'technology_name' => $name,
                    'technology_slug' => $slug,
                    'is_active' => true,
                ]);
            }

            $technologyIds[] = $technology->technology_id;
        }

        return array_unique($technologyIds);
    }


    public function publishProject(User $user, int $id): array
    {
        $project = Project::query()
            ->with('contentItem')
            ->findOrFail($id);

        $actorContext = app(DatabaseActorContext::class);

        $actorContext->set($user);

        try {
            // The stored procedure handles all publication rules.
            $result = DB::select(
                'CALL sp_request_content_publication(?, ?)',
                [$project->content_id, $user->user_id]
            );

            return [
                'project' => $project->fresh()->load([
                    'contentItem.owner',
                    'technologies',
                ]),
                'publication' => $result[0] ?? null,
            ];
        } finally {
            $actorContext->clear();
        }
    }

    public function rateProject(
    User $user,
    int $projectId,
    array $data
    ): array {
        $visible = Project::query()->where('content_id', $projectId)
            ->whereHas('contentItem', fn ($query) => $query->where('lifecycle_status', 'published')->where('visibility', 'public'))
            ->exists();
        abort_unless($visible, 404, 'Project not found.');

        $actorContext = app(DatabaseActorContext::class);
        $actorContext->set($user);

        try {
            $result = DB::select(
                'CALL sp_rate_project(?, ?, ?, ?)',
                [
                    $projectId,
                    $user->user_id,
                    $data['score'],
                    $data['feedback'] ?? null,
                ]
            );

            return (array) ($result[0] ?? []);
        } finally {
            $actorContext->clear();
        }
    }

    public function getProjectRatings(int $projectId)
    {
        $project = Project::query()
            ->where('content_id', $projectId)
            ->whereHas('contentItem', function ($query) {
                $query->where('lifecycle_status', 'published')
                    ->where('visibility', 'public');
            })
            ->firstOrFail();

        return $project->ratings()
            ->where('rating_status', 'active')
            ->with('rater:user_id,display_name')
            ->latest('rating_id')
            ->paginate(20);
    }
}
