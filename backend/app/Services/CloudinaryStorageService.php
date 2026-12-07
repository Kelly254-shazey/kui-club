<?php

namespace App\Services;

use Cloudinary\Asset\AssetType;
use Cloudinary\Asset\DeliveryType;
use Cloudinary\Cloudinary;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use RuntimeException;

class CloudinaryStorageService
{
    private Cloudinary $cloudinary;

    public function __construct()
    {
        $this->cloudinary = new Cloudinary([
            'cloud' => [
                'cloud_name' => config('cloudinary.cloud_name'),
                'api_key' => config('cloudinary.api_key'),
                'api_secret' => config('cloudinary.api_secret'),
            ],
            'url' => [
                'secure' => true,
            ],
        ]);
    }

    /**
     * Upload an academic resource to Cloudinary.
     */
    public function upload(UploadedFile $file): array
    {
        $extension = strtolower(
            pathinfo(
                $file->getClientOriginalName(),
                PATHINFO_EXTENSION
            )
        );

        $allowedExtensions = [
            'pdf', 'doc', 'docx',
            'ppt', 'pptx', 'xls', 'xlsx',
            'mp4',
        ];

        if (! in_array($extension, $allowedExtensions, true)) {
            throw new RuntimeException(
                'Unsupported academic resource file type.'
            );
        }

        $resourceType = $extension === 'mp4'
            ? 'video'
            : 'raw';

        $publicId = (string) Str::uuid();

        if ($resourceType === 'raw') {
            $publicId .= '.'.$extension;
        }

        $result = $this->cloudinary
            ->uploadApi()
            ->upload(
                $file->getRealPath(),
                [
                    AssetType::KEY => $resourceType,
                    DeliveryType::KEY => 'authenticated',
                    'folder' => 'kui-club/academic-resources',
                    'public_id' => $publicId,
                    'format' => $extension,
                    'filename_override' => $file->getClientOriginalName(),
                    'use_filename' => false,
                    'unique_filename' => false,
                ]
            );

        if (
            ! isset($result['public_id']) ||
            ! is_string($result['public_id']) ||
            trim($result['public_id']) === ''
        ) {
            throw new RuntimeException(
                'Cloudinary returned an incomplete upload response.'
            );
        }

        return [
            'storage_provider' => 'cloudinary',
            'storage_key' => $result['public_id'],
            'resource_type' => $resourceType,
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
        ];
    }

    /**
     * Upload project media (images and videos) to Cloudinary.
     */
    public function uploadProjectMedia(UploadedFile $file): array
    {
        $extension = strtolower(
            pathinfo(
                $file->getClientOriginalName(),
                PATHINFO_EXTENSION
            )
        );

        $allowedExtensions = [
            'jpg', 'jpeg', 'png', 'webp', 'gif', 'mp4',
        ];

        if (! in_array($extension, $allowedExtensions, true)) {
            throw new RuntimeException(
                'Unsupported project media file type.'
            );
        }

        $resourceType = $extension === 'mp4'
            ? 'video'
            : 'image';

        $publicId = (string) Str::uuid();

        $result = $this->cloudinary
            ->uploadApi()
            ->upload(
                $file->getRealPath(),
                [
                    AssetType::KEY => $resourceType,
                    DeliveryType::KEY => 'authenticated',
                    'folder' => 'kui-club/project-media',
                    'public_id' => $publicId,
                    'format' => $extension,
                    'filename_override' => $file->getClientOriginalName(),
                    'use_filename' => false,
                    'unique_filename' => false,
                ]
            );

        if (
            ! isset($result['public_id']) ||
            ! is_string($result['public_id']) ||
            trim($result['public_id']) === ''
        ) {
            throw new RuntimeException(
                'Cloudinary returned an incomplete upload response.'
            );
        }

        return [
            'storage_provider' => 'cloudinary',
            'storage_key' => $result['public_id'],
            'resource_type' => $resourceType,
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
        ];
    }

    /**
     * Generate a temporary authenticated download URL.
     *
     * Default expiration: 10 minutes.
     */
    public function generateDownloadUrl(
        string $storageKey,
        string $extension,
        int $expirationMinutes = 10
    ): string {

        $extension = strtolower($extension);

        $resourceType = $this->resolveResourceType($extension);

        return $this->cloudinary
            ->uploadApi()
            ->privateDownloadUrl(
                $storageKey,
                $extension,
                [
                    AssetType::KEY => $resourceType,
                    DeliveryType::KEY => 'authenticated',
                    'expires_at' => time() + ($expirationMinutes * 60),
                ]
            );
    }

    /**
     * Delete an authenticated asset from Cloudinary.
     */
    public function delete(
        string $storageKey,
        string $extension
    ): void {
        if (trim($storageKey) === '') {
            throw new RuntimeException(
                'A Cloudinary storage key is required.'
            );
        }

        $resourceType = $this->resolveResourceType(
            strtolower($extension)
        );

        $result = $this->cloudinary
            ->uploadApi()
            ->destroy(
                $storageKey,
                [
                    AssetType::KEY => $resourceType,
                    DeliveryType::KEY => 'authenticated',
                    'invalidate' => true,
                ]
            );

        if (! in_array($result['result'] ?? null, ['ok', 'not found'], true)) {
            throw new RuntimeException(
                'Cloudinary did not confirm asset deletion.'
            );
        }
    }

    /**
     * Determine Cloudinary resource type from file extension.
     */
    private function resolveResourceType(string $extension): string
    {
        return match ($extension) {
            'mp4' => 'video',

            'jpg', 'jpeg', 'png', 'webp', 'gif' => 'image',

            'pdf', 'doc', 'docx',
            'ppt', 'pptx', 'xls', 'xlsx' => 'raw',

            default => throw new RuntimeException(
                'Unsupported Cloudinary resource type.'
            ),
        };
    }
}
