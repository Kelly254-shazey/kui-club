<?php

namespace App\Services\AcademicResources;

use App\Models\AcademicResource;
use App\Models\AcademicResourceVersion;
use App\Models\ContentAttachment;
use App\Models\ContentItem;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

class AcademicResourceService
{
    public function create(
        array $data,
        User $user,
        ?string $clientIp = null
    ): array {

        $file = $data['file'] ?? null;

        unset($data['file']);

        $changeSummary = $data['change_summary'] ?? null;

        unset($data['change_summary']);

        $requestId = (string) Str::uuid();

        $storageKey = null;

        $disk = Storage::disk('resource_files');

        // Set database audit context.
        DB::statement(
            'SET @kui_actor_user_id = ?,
                 @kui_request_id = ?,
                 @kui_client_ip = ?',
            [
                $user->user_id,
                $requestId,
                $clientIp,
            ]
        );

        try {

            /*
             * STEP 1: Store the uploaded file privately.
             */

            $attachmentData = null;

            if ($file instanceof UploadedFile) {

                $extension = strtolower(
                    $file->guessExtension() ?? ''
                );

                if (!$extension) {
                    throw new RuntimeException(
                        'Unable to determine the uploaded file type.'
                    );
                }

                $storageKey = 'academic-resources/'
                    . Str::uuid()
                    . '.'
                    . $extension;

                $stored = $disk->putFileAs(
                    'academic-resources',
                    $file,
                    basename($storageKey)
                );

                if (!$stored) {
                    throw new RuntimeException(
                        'Failed to store the uploaded file.'
                    );
                }

                $attachmentData = [
                    'storage_provider' => 'local',
                    'storage_key' => $storageKey,
                    'original_filename' => mb_substr(
                        basename($file->getClientOriginalName()),
                        0,
                        255
                    ),
                    'mime_type' => $file->getMimeType(),
                    'file_extension' => $extension,
                    'byte_size' => $file->getSize(),
                    'checksum_sha256' => hash_file(
                        'sha256',
                        $file->getRealPath()
                    ),
                    'media_role' => $extension === 'mp4'
                        ? 'video'
                        : 'document',
                    'scan_status' => 'clean',
                    'storage_status' => 'available',
                    'is_primary' => true,
                    'sort_order' => 0,
                ];
            }

            /*
             * STEP 2: Create database records.
             */

            try {

                $resource = DB::transaction(function () use (
                    $data,
                    $user,
                    $changeSummary,
                    $attachmentData
                ) {

                    // Create the parent content record.
                    $contentItem = ContentItem::create([
                        'owner_id' => $user->user_id,
                        'content_type' => 'academic_resource',
                        'lifecycle_status' => 'draft',
                        'visibility' => 'public',
                        'title_search' => $data['title'],
                    ]);

                    // Create the academic resource.
                    $resource = AcademicResource::create([
                        'content_id' => $contentItem->content_id,
                        'category_id' => $data['category_id'],
                        'course_unit_id' => $data['course_unit_id'] ?? null,
                        'academic_term_id' => $data['academic_term_id'] ?? null,
                        'title' => $data['title'],
                        'description' => $data['description'] ?? null,
                        'resource_type' => $data['resource_type'],
                        'publication_year' => $data['publication_year'] ?? null,
                        'external_url' => $data['external_url'] ?? null,
                        'sharing_policy' => $data['sharing_policy'],
                        'copyright_note' => $data['copyright_note'] ?? null,
                    ]);

                    $attachmentId = null;

                    // Create the attachment record if a file was uploaded.
                    if ($attachmentData !== null) {

                        $attachment = ContentAttachment::create(
                            array_merge(
                                [
                                    'content_id' => $contentItem->content_id,
                                    'uploaded_by' => $user->user_id,
                                ],
                                $attachmentData
                            )
                        );

                        $attachmentId = $attachment->attachment_id;
                    }

                    // Create the initial resource version.
                    if (
                        $attachmentId !== null ||
                        !empty($data['external_url'])
                    ) {

                        AcademicResourceVersion::create([
                            'content_id' => $contentItem->content_id,
                            'version_no' => 1,
                            'attachment_id' => $attachmentId,
                            'external_url' => $data['external_url'] ?? null,
                            'change_summary' => $changeSummary,
                            'uploaded_by' => $user->user_id,
                        ]);
                    }

                    return $resource;
                });

            } catch (Throwable $exception) {

                // Database creation failed: remove the stored file.
                if ($storageKey !== null) {
                    $disk->delete($storageKey);
                }

                throw $exception;
            }

            /*
             * STEP 3: Request publication.
             *
             * This runs after the Laravel transaction commits
             * because the stored procedure manages its own transaction.
             */

            $result = DB::select(
                'CALL sp_request_content_publication(?, ?)',
                [
                    $resource->content_id,
                    $user->user_id,
                ]
            );

            if (
                empty($result) ||
                !isset($result[0]->publication_status)
            ) {
                throw new RuntimeException(
                    'The publication procedure returned no status.'
                );
            }

            /*
             * STEP 4: Return the created resource.
             */

            $resource->load([
                'category',
                'courseUnit',
                'academicTerm',
                'versions',
            ]);

            return [
                'resource' => $resource,
                'publication_status' => $result[0]->publication_status,
            ];

        } finally {

            // Clear audit context from the database connection.
            DB::statement(
                'SET @kui_actor_user_id = NULL,
                     @kui_request_id = NULL,
                     @kui_client_ip = NULL'
            );
        }
    }

    public function update(
        int $contentId,
        array $data,
        User $user,
        ?string $clientIp = null
    ): AcademicResource {
        $resource = AcademicResource::with('contentItem')
            ->findOrFail($contentId);

        $contentItem = $resource->contentItem;

        if (!$contentItem || $contentItem->content_type !== 'academic_resource') {
            abort(404, 'Academic resource not found.');
        }

        // Check whether the user can edit this resource.
        $isOwner = (int) $contentItem->owner_id === (int) $user->user_id;

        $canEditOwn = $isOwner && $user->hasPermission('content.publish_own');
        $canEditAny = $user->hasPermission('content.publish_any');

        if (!$canEditOwn && !$canEditAny) {
            abort(403, 'You are not authorized to edit this resource.');
        }

        // Only allow these resource fields to be updated.
        $allowedFields = [
            'title',
            'description',
            'category_id',
            'course_unit_id',
            'academic_term_id',
            'resource_type',
            'publication_year',
            'external_url',
            'sharing_policy',
            'copyright_note',
        ];

        $updates = array_intersect_key(
            $data,
            array_flip($allowedFields)
        );

        $requestId = (string) Str::uuid();

        DB::statement(
            'SET @kui_actor_user_id = ?, @kui_request_id = ?, @kui_client_ip = ?',
            [$user->user_id, $requestId, $clientIp]
        );

        try {
            DB::transaction(function () use (
                $resource,
                $contentItem,
                $updates
            ) {
                $resource->fill($updates);
                $resource->save();

                // Keep the searchable title in sync.
                if (array_key_exists('title', $updates)) {
                    $contentItem->update([
                        'title_search' => $updates['title'],
                    ]);
                }
            });

            return $resource->fresh([
                'category',
                'courseUnit',
                'academicTerm',
                'versions',
            ]);
        } finally {
            DB::statement(
                'SET @kui_actor_user_id = NULL, @kui_request_id = NULL, @kui_client_ip = NULL'
            );
        }
    }

    public function delete(int $contentId,User $user,?string $clientIp = null): array 
    {

        $requestId = (string) Str::uuid();

        DB::statement(
            'SET @kui_actor_user_id = ?, @kui_request_id = ?, @kui_client_ip = ?',
            [$user->user_id, $requestId, $clientIp]
        );

        try {
            return DB::transaction(function () use ($contentId, $user) {

                // Find the content item.
                $contentItem = ContentItem::where(
                    'content_id',
                    $contentId
                )
                    ->where('content_type', 'academic_resource')
                    ->lockForUpdate()
                    ->firstOrFail();

                // Check whether the user owns this resource.
                $isOwner = (int) $contentItem->owner_id === (int) $user->user_id;

                // Check permissions.
                $canEditOwn = $isOwner &&
                    $user->hasPermission('content.publish_own');

                $canManageAny = $user->hasPermission('content.publish_any');

                if (!$canEditOwn && !$canManageAny) {
                    abort(403, 'You are not authorized to delete this resource.');
                }

                // Soft-delete the content item.
                $contentItem->delete();

                return [
                    'content_id' => $contentId,
                    'deleted' => true,
                    'deleted_at' => $contentItem->deleted_at,
                ];
            });

        } finally {
            DB::statement(
                'SET @kui_actor_user_id = NULL,
                    @kui_request_id = NULL,
                    @kui_client_ip = NULL'
            );
        }
    }

    public function download(int $contentId, int $attachmentId): array {

        // Find the resource.
        $resource = AcademicResource::where('content_id', $contentId)
            ->whereHas('contentItem', function ($query) {
                $query->where('lifecycle_status', 'published')
                    ->where('visibility', 'public');
            })
            ->firstOrFail();

        // Find an eligible attachment belonging to this resource.
        $attachment = ContentAttachment::where('attachment_id', $attachmentId)
            ->where('content_id', $contentId)
            ->where('scan_status', 'clean')
            ->where('storage_status', 'available')
            ->whereNull('deleted_at')
            ->firstOrFail();

        // Access the private storage disk.
        $disk = Storage::disk('resource_files');

        // Confirm the actual file exists.
        if (!$disk->exists($attachment->storage_key)) {
            abort(404, 'Resource file not found.');
        }

        return [
            'disk' => $disk,
            'attachment' => $attachment,
        ];
    }

}
