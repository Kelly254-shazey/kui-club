<?php

namespace App\Services\AcademicResources;

use App\Models\AcademicResource;
use App\Models\AcademicResourceVersion;
use App\Models\ContentAttachment;
use App\Models\ContentItem;
use App\Models\User;
use App\Services\CloudinaryStorageService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

class AcademicResourceService
{
    public function __construct(
        private CloudinaryStorageService $cloudinaryStorage
    ) {}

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

        $attachmentData = null;

        $this->setAuditContext($user, $requestId, $clientIp);

        try {

            /*
             * Upload outside the database transaction so a failed insert can
             * be rolled back and the external asset cleaned up afterward.
             */

            if ($file instanceof UploadedFile) {
                $attachmentData = $this->uploadAttachmentData($file);
            }

            try {
                $resource = DB::connection()->transaction(function () use (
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
                        ! empty($data['external_url'])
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
                if ($attachmentData !== null) {
                    try {
                        $this->cloudinaryStorage->delete(
                            $attachmentData['storage_key'],
                            $attachmentData['file_extension']
                        );
                    } catch (Throwable $cleanupException) {
                        Log::error(
                            'Cloudinary cleanup failed after academic resource database rollback.',
                            [
                                'storage_key' => $attachmentData['storage_key'],
                                'exception_class' => $cleanupException::class,
                            ]
                        );
                    }
                }

                throw $exception;
            }

            /*
             * STEP 3: Request publication.
             *
             * This runs after the Laravel transaction commits
             * because the stored procedure manages its own transaction.
             */

            $result = $this->requestPublication(
                $resource->content_id,
                $user->user_id
            );

            if (
                empty($result) ||
                ! isset($result[0]->publication_status)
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

            $this->clearAuditContext();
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

        if (! $contentItem || $contentItem->content_type !== 'academic_resource') {
            abort(404, 'Academic resource not found.');
        }

        $this->authorizeResourceUpdate($contentItem, $user);

        $file = $data['file'] ?? null;
        unset($data['file']);

        $changeSummary = $data['change_summary'] ?? null;
        unset($data['change_summary']);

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

        $attachmentData = $file instanceof UploadedFile
            ? $this->uploadAttachmentData($file)
            : null;

        if ($attachmentData !== null) {
            $updates['external_url'] = $data['external_url'] ?? null;
        }

        $requestId = (string) Str::uuid();

        try {
            $this->setAuditContext($user, $requestId, $clientIp);

            $resource = DB::connection()->transaction(function () use (
                $contentId,
                $user,
                $updates,
                $attachmentData,
                $changeSummary
            ) {
                $resource = AcademicResource::query()
                    ->where('content_id', $contentId)
                    ->lockForUpdate()
                    ->firstOrFail();

                $contentItem = ContentItem::query()
                    ->where('content_id', $contentId)
                    ->lockForUpdate()
                    ->firstOrFail();

                if ($contentItem->content_type !== 'academic_resource') {
                    abort(404, 'Academic resource not found.');
                }

                $this->authorizeResourceUpdate($contentItem, $user);

                $resource->fill($updates);
                $resource->save();

                // Keep the searchable title in sync.
                if (array_key_exists('title', $updates)) {
                    $contentItem->update([
                        'title_search' => $updates['title'],
                    ]);
                }

                if ($attachmentData !== null) {
                    ContentAttachment::query()
                        ->where('content_id', $contentId)
                        ->whereNull('deleted_at')
                        ->where('is_primary', true)
                        ->lockForUpdate()
                        ->update(['is_primary' => false]);

                    $attachment = ContentAttachment::create(array_merge(
                        [
                            'content_id' => $contentId,
                            'uploaded_by' => $user->user_id,
                        ],
                        $attachmentData,
                        [
                            'sort_order' => (int) ContentAttachment::query()
                                ->where('content_id', $contentId)
                                ->max('sort_order') + 1,
                        ]
                    ));

                    $versionNo = (int) AcademicResourceVersion::query()
                        ->where('content_id', $contentId)
                        ->max('version_no') + 1;

                    AcademicResourceVersion::create([
                        'content_id' => $contentId,
                        'version_no' => $versionNo,
                        'attachment_id' => $attachment->attachment_id,
                        'external_url' => $resource->external_url,
                        'change_summary' => $changeSummary,
                        'uploaded_by' => $user->user_id,
                    ]);
                }

                return $resource;
            });
        } catch (Throwable $exception) {
            if ($attachmentData !== null) {
                try {
                    $this->cloudinaryStorage->delete(
                        $attachmentData['storage_key'],
                        $attachmentData['file_extension']
                    );
                } catch (Throwable $cleanupException) {
                    Log::error(
                        'Cloudinary cleanup failed after academic resource update rollback.',
                        [
                            'storage_key' => $attachmentData['storage_key'],
                            'exception_class' => $cleanupException::class,
                        ]
                    );
                }
            }

            throw $exception;
        } finally {
            $this->clearAuditContext();
        }

        return $resource->fresh([
            'category',
            'courseUnit',
            'academicTerm',
            'versions',
        ]);
    }

    public function delete(int $contentId, User $user, ?string $clientIp = null): array
    {

        $requestId = (string) Str::uuid();

        $this->setAuditContext($user, $requestId, $clientIp);

        try {
            $deletion = DB::connection()->transaction(function () use ($contentId, $user) {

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

                if (! $canEditOwn && ! $canManageAny) {
                    abort(403, 'You are not authorized to delete this resource.');
                }

                $attachments = ContentAttachment::query()
                    ->where('content_id', $contentId)
                    ->whereNull('deleted_at')
                    ->get([
                        'attachment_id',
                        'storage_provider',
                        'storage_key',
                        'file_extension',
                    ]);

                // Soft-delete the content item.
                $contentItem->delete();

                return [
                    'result' => [
                        'content_id' => $contentId,
                        'deleted' => true,
                        'deleted_at' => $contentItem->deleted_at,
                    ],
                    'attachments' => $attachments,
                ];
            });

            $cleanupPending = false;

            foreach ($deletion['attachments'] as $attachment) {
                if ($attachment->storage_provider !== 'cloudinary') {
                    continue;
                }

                if (
                    ! is_string($attachment->storage_key) ||
                    trim($attachment->storage_key) === '' ||
                    ! is_string($attachment->file_extension) ||
                    trim($attachment->file_extension) === ''
                ) {
                    $cleanupPending = true;

                    Log::warning(
                        'Cloudinary cleanup skipped because attachment metadata is incomplete.',
                        ['attachment_id' => $attachment->attachment_id]
                    );

                    continue;
                }

                try {
                    $this->cloudinaryStorage->delete(
                        $attachment->storage_key,
                        $attachment->file_extension
                    );
                } catch (Throwable $exception) {
                    $cleanupPending = true;

                    Log::error('Cloudinary academic resource deletion failed.', [
                        'attachment_id' => $attachment->attachment_id,
                        'exception_class' => $exception::class,
                    ]);
                }
            }

            return [
                ...$deletion['result'],
                'storage_cleanup_pending' => $cleanupPending,
            ];

        } finally {
            $this->clearAuditContext();
        }
    }

    public function download(int $contentId, int $attachmentId): array
    {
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

        if ($attachment->storage_provider === 'cloudinary') {
            if (
                ! is_string($attachment->storage_key) ||
                trim($attachment->storage_key) === '' ||
                ! is_string($attachment->file_extension) ||
                trim($attachment->file_extension) === ''
            ) {
                abort(404, 'Resource file not found.');
            }

            try {
                $downloadUrl = $this->cloudinaryStorage->generateDownloadUrl(
                    $attachment->storage_key,
                    $attachment->file_extension,
                    10
                );
            } catch (Throwable $exception) {
                Log::error('Cloudinary academic resource download URL generation failed.', [
                    'attachment_id' => $attachment->attachment_id,
                    'exception_class' => $exception::class,
                ]);

                throw new RuntimeException(
                    'Unable to generate the academic resource download link.'
                );
            }

            if (filter_var($downloadUrl, FILTER_VALIDATE_URL) === false) {
                Log::error('Cloudinary returned an invalid academic resource download URL.', [
                    'attachment_id' => $attachment->attachment_id,
                ]);

                throw new RuntimeException(
                    'Unable to generate the academic resource download link.'
                );
            }

            return [
                'download_url' => $downloadUrl,
                'attachment' => $attachment,
            ];
        }

        if ($attachment->storage_provider !== 'local') {
            abort(404, 'Resource file not found.');
        }

        if (! is_string($attachment->storage_key) || trim($attachment->storage_key) === '') {
            abort(404, 'Resource file not found.');
        }

        // Keep legacy local attachments downloadable during migration.
        $disk = Storage::disk('resource_files');

        // Confirm the actual file exists.
        if (! $disk->exists($attachment->storage_key)) {
            abort(404, 'Resource file not found.');
        }

        return [
            'disk' => $disk,
            'attachment' => $attachment,
        ];
    }

    private function setAuditContext(
        User $user,
        string $requestId,
        ?string $clientIp
    ): void {
        if (! in_array(DB::connection()->getDriverName(), ['mysql', 'mariadb'], true)) {
            return;
        }

        DB::connection()->statement(
            'SET @kui_actor_user_id = ?, @kui_request_id = ?, @kui_client_ip = ?',
            [$user->user_id, $requestId, $clientIp]
        );
    }

    private function uploadAttachmentData(UploadedFile $file): array
    {
        try {
            $uploadedFile = $this->cloudinaryStorage->upload($file);
        } catch (Throwable $exception) {
            Log::error('Cloudinary academic resource upload failed.', [
                'exception_class' => $exception::class,
            ]);

            throw new RuntimeException(
                'Unable to upload the academic resource file.'
            );
        }

        $storageKey = $uploadedFile['storage_key'] ?? null;
        $extension = strtolower(
            (string) (
                $uploadedFile['file_extension'] ??
                pathinfo($file->getClientOriginalName(), PATHINFO_EXTENSION)
            )
        );

        if (
            ($uploadedFile['storage_provider'] ?? null) !== 'cloudinary' ||
            ! is_string($storageKey) ||
            trim($storageKey) === '' ||
            $extension === ''
        ) {
            if (
                is_string($storageKey) &&
                trim($storageKey) !== '' &&
                $extension !== ''
            ) {
                try {
                    $this->cloudinaryStorage->delete($storageKey, $extension);
                } catch (Throwable $cleanupException) {
                    Log::error(
                        'Cloudinary cleanup failed after an incomplete upload response.',
                        [
                            'storage_key' => $storageKey,
                            'exception_class' => $cleanupException::class,
                        ]
                    );
                }
            }

            throw new RuntimeException(
                'Cloudinary returned incomplete upload information.'
            );
        }

        return [
            'storage_provider' => 'cloudinary',
            'storage_key' => $storageKey,
            'original_filename' => $uploadedFile['original_filename']
                ?? basename($file->getClientOriginalName()),
            'mime_type' => $uploadedFile['mime_type']
                ?? $file->getMimeType(),
            'file_extension' => $extension,
            'byte_size' => $uploadedFile['byte_size']
                ?? $file->getSize(),
            'checksum_sha256' => $uploadedFile['checksum_sha256']
                ?? hash_file('sha256', $file->getRealPath()),
            'media_role' => $extension === 'mp4'
                ? 'video'
                : 'document',
            'scan_status' => 'pending',
            'storage_status' => 'available',
            'is_primary' => true,
            'sort_order' => 0,
        ];
    }

    private function authorizeResourceUpdate(
        ContentItem $contentItem,
        User $user
    ): void {
        $isOwner = (int) $contentItem->owner_id === (int) $user->user_id;

        $canEditOwn = $isOwner && $user->hasPermission('content.publish_own');
        $canEditAny = $user->hasPermission('content.publish_any');

        if (! $canEditOwn && ! $canEditAny) {
            abort(403, 'You are not authorized to edit this resource.');
        }
    }

    private function clearAuditContext(): void
    {
        if (! in_array(DB::connection()->getDriverName(), ['mysql', 'mariadb'], true)) {
            return;
        }

        DB::connection()->statement(
            'SET @kui_actor_user_id = NULL, @kui_request_id = NULL, @kui_client_ip = NULL'
        );
    }

    protected function requestPublication(int $contentId, int $userId): array
    {
        return DB::select(
            'CALL sp_request_content_publication(?, ?)',
            [$contentId, $userId]
        );
    }
}
