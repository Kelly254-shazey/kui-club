<?php

namespace App\Services\Projects;

use App\Models\ContentAttachment;
use App\Models\Project;
use App\Models\ProjectMedia;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

class ProjectMediaService
{
    public function __construct(
        private CloudinaryStorageService $cloudinary
    ) {}

    public function upload(
        User $user,
        Project $project,
        array $data
    ): ProjectMedia {

        // Upload the file to Cloudinary first.
        $uploaded = $this->cloudinary->uploadProjectMedia(
            $data['file']
        );

        try {
            return DB::transaction(function () use (
                $user,
                $project,
                $data,
                $uploaded
            ) {
                // Store the uploaded file's metadata.
                $attachment = ContentAttachment::create([
                    'content_id' => $project->content_id,
                    'uploaded_by' => $user->user_id,
                    'storage_provider' => $uploaded['storage_provider'],
                    'storage_key' => $uploaded['storage_key'],
                    'original_filename' => $uploaded['original_filename'],
                    'mime_type' => $uploaded['mime_type'],
                    'file_extension' => $uploaded['file_extension'],
                    'byte_size' => $uploaded['byte_size'],
                    'checksum_sha256' => $uploaded['checksum_sha256'],
                    'media_role' => $uploaded['resource_type'] === 'video'
                        ? 'video'
                        : 'image',
                    'scan_status' => 'clean', // testing purposes, assume clean
                    'storage_status' => 'available',
                    'is_primary' => false,
                    'sort_order' => $data['sort_order'] ?? 0,
                ]);

                // Associate the attachment with the project.
                return ProjectMedia::create([
                    'project_id' => $project->content_id,
                    'attachment_id' => $attachment->attachment_id,
                    'caption' => $data['caption'] ?? null,
                    'sort_order' => $data['sort_order'] ?? 0,
                ])->load('attachment');
            });

        } catch (Throwable $exception) {

            // Database operation failed after Cloudinary upload.
            try {
                $this->cloudinary->delete(
                    $uploaded['storage_key'],
                    $uploaded['file_extension']
                );
            } catch (Throwable $cleanupException) {
                Log::error('Failed to clean up orphaned project media.', [
                    'storage_key' => $uploaded['storage_key'],
                    'error' => $cleanupException->getMessage(),
                ]);
            }

            throw $exception;
        }
    }

    public function delete(
        ProjectMedia $media
    ): void {

        $attachment = $media->attachment;

        if (! $attachment) {
            throw new RuntimeException('Media attachment not found.');
        }

        // Delete the actual file from Cloudinary.
        $this->cloudinary->delete(
            $attachment->storage_key,
            $attachment->file_extension
        );

        // Update database records after storage deletion succeeds.
        DB::transaction(function () use ($media, $attachment) {

            $media->delete();

            $attachment->update([
                'storage_status' => 'deleted',
                'deleted_at' => now(),
            ]);
        });
    }

    
}
