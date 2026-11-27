<?php

use App\Models\AcademicResource;
use App\Models\AcademicResourceVersion;
use App\Models\ContentAttachment;
use App\Models\ContentItem;
use App\Models\User;
use App\Services\AcademicResources\AcademicResourceService;
use App\Services\CloudinaryStorageService;
use Illuminate\Database\QueryException;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpKernel\Exception\HttpException;

use function Pest\Laravel\mock;

function createAcademicResourceServiceTestSchema(): void
{
    $schema = Schema::connection('sqlite');

    foreach ([
        'academic_resource_versions',
        'content_attachments',
        'academic_resources',
        'content_items',
        'resource_categories',
        'course_units',
        'academic_terms',
    ] as $table) {
        $schema->dropIfExists($table);
    }

    $schema->create('content_items', function (Blueprint $table) {
        $table->bigIncrements('content_id');
        $table->unsignedBigInteger('owner_id');
        $table->string('content_type');
        $table->string('lifecycle_status');
        $table->string('visibility');
        $table->string('title_search')->nullable();
        $table->timestamp('published_at')->nullable();
        $table->timestamps();
        $table->softDeletes();
    });

    $schema->create('academic_resources', function (Blueprint $table) {
        $table->unsignedBigInteger('content_id')->primary();
        $table->unsignedBigInteger('category_id');
        $table->unsignedBigInteger('course_unit_id')->nullable();
        $table->unsignedBigInteger('academic_term_id')->nullable();
        $table->string('title');
        $table->text('description')->nullable();
        $table->string('resource_type');
        $table->unsignedSmallInteger('publication_year')->nullable();
        $table->string('external_url')->nullable();
        $table->string('sharing_policy');
        $table->string('copyright_note')->nullable();

    });

    $schema->create('content_attachments', function (Blueprint $table) {
        $table->bigIncrements('attachment_id');
        $table->unsignedBigInteger('content_id');
        $table->unsignedBigInteger('uploaded_by');
        $table->string('storage_provider');
        $table->string('storage_key');
        $table->string('original_filename');
        $table->string('mime_type');
        $table->string('file_extension')->nullable();
        $table->unsignedBigInteger('byte_size');
        $table->string('checksum_sha256', 64);
        $table->string('media_role');
        $table->string('scan_status');
        $table->string('storage_status');
        $table->boolean('is_primary');
        $table->unsignedSmallInteger('sort_order');
        $table->timestamp('uploaded_at')->nullable();
        $table->timestamp('scanned_at')->nullable();
        $table->timestamp('deleted_at')->nullable();
    });

    $schema->create('academic_resource_versions', function (Blueprint $table) {
        $table->bigIncrements('resource_version_id');
        $table->unsignedBigInteger('content_id');
        $table->unsignedInteger('version_no');
        $table->unsignedBigInteger('attachment_id')->nullable();
        $table->string('external_url')->nullable();
        $table->string('change_summary')->nullable();
        $table->unsignedBigInteger('uploaded_by');
        $table->timestamp('created_at')->nullable();
    });

    $schema->create('resource_categories', function (Blueprint $table) {
        $table->bigIncrements('category_id');
        $table->string('category_name')->nullable();
        $table->string('category_key')->nullable();
    });

    $schema->create('course_units', function (Blueprint $table) {
        $table->bigIncrements('course_unit_id');
        $table->string('course_code')->nullable();
        $table->string('unit_name')->nullable();
    });

    $schema->create('academic_terms', function (Blueprint $table) {
        $table->bigIncrements('academic_term_id');
        $table->string('term_name')->nullable();
        $table->string('academic_year')->nullable();
        $table->date('starts_on')->nullable();
        $table->date('ends_on')->nullable();
    });
}

function resourceOwner(int $userId = 15): User
{
    $user = new User;
    $user->user_id = $userId;
    $user->account_status = 'active';
    $user->email_verified_at = '2026-01-01 00:00:00';

    return $user;
}

function academicResourceTestService(
    CloudinaryStorageService $cloudinary
): AcademicResourceService {
    return new class($cloudinary) extends AcademicResourceService
    {
        protected function requestPublication(int $contentId, int $userId): array
        {
            return [(object) ['publication_status' => 'draft']];
        }
    };
}

function publishedResourceWithAttachment(array $attachmentOverrides = []): array
{
    $content = ContentItem::create([
        'owner_id' => 15,
        'content_type' => 'academic_resource',
        'lifecycle_status' => 'published',
        'visibility' => 'public',
        'title_search' => 'Test resource',
    ]);

    $resource = AcademicResource::create([
        'content_id' => $content->content_id,
        'category_id' => 1,
        'title' => 'Test resource',
        'resource_type' => 'lecture_note',
        'sharing_policy' => 'club_approved',
    ]);

    $attachment = ContentAttachment::create(array_merge([
        'content_id' => $content->content_id,
        'uploaded_by' => 15,
        'storage_provider' => 'cloudinary',
        'storage_key' => 'kui-club/academic-resources/test-asset',
        'original_filename' => 'test.pdf',
        'mime_type' => 'application/pdf',
        'file_extension' => 'pdf',
        'byte_size' => 12,
        'checksum_sha256' => hash('sha256', 'test-content'),
        'media_role' => 'document',
        'scan_status' => 'clean',
        'storage_status' => 'available',
        'is_primary' => true,
        'sort_order' => 0,
    ], $attachmentOverrides));

    return [$resource, $attachment, $content];
}

it('persists Cloudinary metadata for academic resource file uploads', function (
    string $filename,
    string $mediaRole
) {
    createAcademicResourceServiceTestSchema();

    $file = UploadedFile::fake()->createWithContent($filename, 'sample bytes');
    $cloudinary = mock(CloudinaryStorageService::class);
    $cloudinary->shouldReceive('upload')->once()->with($file)->andReturn([
        'storage_provider' => 'cloudinary',
        'storage_key' => 'kui-club/academic-resources/test-asset',
        'resource_type' => $mediaRole === 'video' ? 'video' : 'raw',
        'original_filename' => $filename,
        'mime_type' => $mediaRole === 'video' ? 'video/mp4' : 'application/octet-stream',
        'file_extension' => pathinfo($filename, PATHINFO_EXTENSION),
        'byte_size' => 12,
        'checksum_sha256' => hash('sha256', 'sample bytes'),
    ]);
    $cloudinary->shouldNotReceive('delete');

    $result = academicResourceTestService($cloudinary)->create([
        'file' => $file,
        'title' => 'Test resource',
        'category_id' => 1,
        'resource_type' => 'lecture_note',
        'sharing_policy' => 'club_approved',
    ], resourceOwner());

    $attachment = ContentAttachment::query()->firstOrFail();

    expect($result['publication_status'])->toBe('draft')
        ->and($attachment->storage_provider)->toBe('cloudinary')
        ->and($attachment->storage_key)->toBe('kui-club/academic-resources/test-asset')
        ->and($attachment->file_extension)->toBe(pathinfo($filename, PATHINFO_EXTENSION))
        ->and($attachment->byte_size)->toBe(12)
        ->and($attachment->checksum_sha256)->toBe(hash('sha256', 'sample bytes'))
        ->and($attachment->media_role)->toBe($mediaRole)
        ->and($attachment->scan_status)->toBe('pending')
        ->and($attachment->storage_status)->toBe('available');

    expect(AcademicResourceVersion::query()->count())->toBe(1)
        ->and(ContentItem::query()->firstOrFail()->lifecycle_status)->toBe('draft');
})->with([
    'PDF document' => ['lecture.pdf', 'document'],
    'DOCX document' => ['lecture.docx', 'document'],
    'MP4 video' => ['lecture.mp4', 'video'],
]);

it('cleans up an uploaded Cloudinary asset when database creation rolls back', function () {
    createAcademicResourceServiceTestSchema();
    DB::connection()->statement("
        CREATE TRIGGER reject_test_resource_title
        BEFORE INSERT ON academic_resources
        WHEN NEW.title = 'force-failure'
        BEGIN
            SELECT RAISE(ABORT, 'forced database failure');
        END
    ");

    $file = UploadedFile::fake()->createWithContent('lecture.pdf', 'sample bytes');
    $cloudinary = mock(CloudinaryStorageService::class);
    $cloudinary->shouldReceive('upload')->once()->andReturn([
        'storage_provider' => 'cloudinary',
        'storage_key' => 'kui-club/academic-resources/test-asset',
        'resource_type' => 'raw',
        'original_filename' => 'lecture.pdf',
        'mime_type' => 'application/pdf',
        'file_extension' => 'pdf',
        'byte_size' => 12,
        'checksum_sha256' => hash('sha256', 'sample bytes'),
    ]);
    $cloudinary->shouldReceive('delete')
        ->once()
        ->with('kui-club/academic-resources/test-asset', 'pdf');

    expect(fn () => app(AcademicResourceService::class)->create([
        'file' => $file,
        'title' => 'force-failure',
        'category_id' => 1,
        'resource_type' => 'lecture_note',
        'sharing_policy' => 'club_approved',
    ], resourceOwner()))->toThrow(QueryException::class);

    expect(ContentItem::query()->count())->toBe(0)
        ->and(ContentAttachment::query()->count())->toBe(0);
});

it('adds an updated file as a new primary resource version', function () {
    createAcademicResourceServiceTestSchema();
    [$resource, $previousAttachment] = publishedResourceWithAttachment();

    $previousVersion = AcademicResourceVersion::create([
        'content_id' => $resource->content_id,
        'version_no' => 1,
        'attachment_id' => $previousAttachment->attachment_id,
        'uploaded_by' => 15,
    ]);

    $file = UploadedFile::fake()->createWithContent('updated.docx', 'new file bytes');
    $cloudinary = mock(CloudinaryStorageService::class);
    $cloudinary->shouldReceive('upload')->once()->with($file)->andReturn([
        'storage_provider' => 'cloudinary',
        'storage_key' => 'kui-club/academic-resources/updated-asset',
        'resource_type' => 'raw',
        'original_filename' => 'updated.docx',
        'mime_type' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'file_extension' => 'docx',
        'byte_size' => 14,
        'checksum_sha256' => hash('sha256', 'new file bytes'),
    ]);
    $cloudinary->shouldNotReceive('delete');

    $user = Mockery::mock(User::class)->makePartial();
    $user->user_id = 15;
    $user->shouldReceive('hasPermission')
        ->with('content.publish_own')
        ->twice()
        ->andReturn(true);
    $user->shouldReceive('hasPermission')
        ->with('content.publish_any')
        ->twice()
        ->andReturn(false);

    $updatedResource = app(AcademicResourceService::class)->update(
        $resource->content_id,
        [
            'title' => 'Updated title',
            'file' => $file,
            'change_summary' => 'Replaced the document',
        ],
        $user
    );

    $previousAttachment->refresh();
    $newAttachment = ContentAttachment::query()
        ->where('storage_key', 'kui-club/academic-resources/updated-asset')
        ->firstOrFail();
    $newVersion = AcademicResourceVersion::query()
        ->where('version_no', 2)
        ->firstOrFail();

    expect($updatedResource->title)->toBe('Updated title')
        ->and($previousAttachment->is_primary)->toBeFalse()
        ->and($newAttachment->is_primary)->toBeTrue()
        ->and($newAttachment->storage_provider)->toBe('cloudinary')
        ->and($newAttachment->scan_status)->toBe('pending')
        ->and($newAttachment->storage_status)->toBe('available')
        ->and($newVersion->attachment_id)->toBe($newAttachment->attachment_id)
        ->and($newVersion->change_summary)->toBe('Replaced the document')
        ->and(AcademicResourceVersion::query()
            ->findOrFail($previousVersion->resource_version_id)
            ->attachment_id)->toBe($previousAttachment->attachment_id)
        ->and(AcademicResourceVersion::query()->count())->toBe(2);
});

it('cleans up the replacement asset when the update transaction rolls back', function () {
    createAcademicResourceServiceTestSchema();
    DB::connection()->statement("
        CREATE TRIGGER reject_test_resource_version
        BEFORE INSERT ON academic_resource_versions
        WHEN NEW.version_no = 2
        BEGIN
            SELECT RAISE(ABORT, 'forced version failure');
        END
    ");
    [$resource, $previousAttachment] = publishedResourceWithAttachment();
    AcademicResourceVersion::create([
        'content_id' => $resource->content_id,
        'version_no' => 1,
        'attachment_id' => $previousAttachment->attachment_id,
        'uploaded_by' => 15,
    ]);

    $file = UploadedFile::fake()->createWithContent('updated.pdf', 'new file bytes');
    $cloudinary = mock(CloudinaryStorageService::class);
    $cloudinary->shouldReceive('upload')->once()->andReturn([
        'storage_provider' => 'cloudinary',
        'storage_key' => 'kui-club/academic-resources/updated-asset',
        'resource_type' => 'raw',
        'original_filename' => 'updated.pdf',
        'mime_type' => 'application/pdf',
        'file_extension' => 'pdf',
        'byte_size' => 14,
        'checksum_sha256' => hash('sha256', 'new file bytes'),
    ]);
    $cloudinary->shouldReceive('delete')
        ->once()
        ->with('kui-club/academic-resources/updated-asset', 'pdf');

    $user = Mockery::mock(User::class)->makePartial();
    $user->user_id = 15;
    $user->shouldReceive('hasPermission')->andReturn(true);

    expect(fn () => app(AcademicResourceService::class)->update(
        $resource->content_id,
        [
            'title' => 'Should roll back',
            'file' => $file,
        ],
        $user
    ))->toThrow(QueryException::class);

    expect(AcademicResource::query()->findOrFail($resource->content_id)->title)
        ->toBe('Test resource')
        ->and(ContentAttachment::query()->count())->toBe(1)
        ->and(ContentAttachment::query()->firstOrFail()->is_primary)->toBeTrue()
        ->and(AcademicResourceVersion::query()->count())->toBe(1);
});

it('rejects unauthorized file updates before uploading to Cloudinary', function () {
    createAcademicResourceServiceTestSchema();
    [$resource] = publishedResourceWithAttachment();

    $file = UploadedFile::fake()->createWithContent('updated.pdf', 'new file bytes');
    mock(CloudinaryStorageService::class)->shouldNotReceive('upload');

    $user = Mockery::mock(User::class)->makePartial();
    $user->user_id = 99;
    $user->shouldReceive('hasPermission')->andReturn(false);

    try {
        app(AcademicResourceService::class)->update(
            $resource->content_id,
            ['file' => $file],
            $user
        );
        test()->fail('Expected an authorization exception.');
    } catch (HttpException $exception) {
        expect($exception->getStatusCode())->toBe(403);
    }
});

it('generates a temporary download URL only for clean available Cloudinary attachments', function () {
    createAcademicResourceServiceTestSchema();
    [$resource, $attachment] = publishedResourceWithAttachment();

    mock(CloudinaryStorageService::class)
        ->shouldReceive('generateDownloadUrl')
        ->once()
        ->with($attachment->storage_key, 'pdf', 10)
        ->andReturn('https://res.cloudinary.com/example/private.pdf');

    $this->actingAs(resourceOwner(), 'sanctum')
        ->getJson("/api/v1/resources/{$resource->content_id}/download/{$attachment->attachment_id}")
        ->assertOk()
        ->assertJsonPath('data.download_url', 'https://res.cloudinary.com/example/private.pdf');
});

it('rejects pending attachments without generating a Cloudinary URL', function () {
    createAcademicResourceServiceTestSchema();
    [$resource, $attachment] = publishedResourceWithAttachment([
        'scan_status' => 'pending',
    ]);

    mock(CloudinaryStorageService::class)
        ->shouldNotReceive('generateDownloadUrl');

    $this->actingAs(resourceOwner(), 'sanctum')
        ->getJson("/api/v1/resources/{$resource->content_id}/download/{$attachment->attachment_id}")
        ->assertNotFound();
});

it('continues serving legacy local attachments', function () {
    createAcademicResourceServiceTestSchema();
    Storage::fake('resource_files');
    [$resource, $attachment] = publishedResourceWithAttachment([
        'storage_provider' => 'local',
        'storage_key' => 'academic-resources/legacy.pdf',
    ]);
    Storage::disk('resource_files')->put($attachment->storage_key, 'legacy file');

    mock(CloudinaryStorageService::class)
        ->shouldNotReceive('generateDownloadUrl');

    $this->actingAs(resourceOwner(), 'sanctum')
        ->get("/api/v1/resources/{$resource->content_id}/download/{$attachment->attachment_id}")
        ->assertOk()
        ->assertHeader('content-type', 'application/pdf');
});

it('forbids deletion by a user without the resource permissions', function () {
    createAcademicResourceServiceTestSchema();
    [$resource, , $content] = publishedResourceWithAttachment();

    $user = Mockery::mock(User::class)->makePartial();
    $user->user_id = 99;
    $user->shouldReceive('hasPermission')->andReturn(false);
    mock(CloudinaryStorageService::class)->shouldNotReceive('delete');

    try {
        app(AcademicResourceService::class)->delete($resource->content_id, $user);
        test()->fail('Expected an authorization exception.');
    } catch (HttpException $exception) {
        expect($exception->getStatusCode())->toBe(403);
    }

    expect(ContentItem::withTrashed()->findOrFail($content->content_id)->trashed())->toBeFalse();
});

it('soft deletes an authorized resource before deleting its Cloudinary asset', function () {
    createAcademicResourceServiceTestSchema();
    [$resource, $attachment, $content] = publishedResourceWithAttachment();

    $user = Mockery::mock(User::class)->makePartial();
    $user->user_id = 15;
    $user->shouldReceive('hasPermission')
        ->with('content.publish_own')
        ->andReturn(true);
    $user->shouldReceive('hasPermission')
        ->with('content.publish_any')
        ->andReturn(false);

    $cloudinary = mock(CloudinaryStorageService::class);
    $cloudinary->shouldReceive('delete')
        ->once()
        ->with($attachment->storage_key, 'pdf')
        ->andReturnUsing(function () use ($content) {
            expect(ContentItem::withTrashed()->findOrFail($content->content_id)->trashed())->toBeTrue();
        });

    $result = app(AcademicResourceService::class)->delete($resource->content_id, $user);

    expect($result['deleted'])->toBeTrue()
        ->and($result['storage_cleanup_pending'])->toBeFalse()
        ->and(ContentItem::withTrashed()->findOrFail($content->content_id)->trashed())->toBeTrue();
});

it('allows a user with publish-any permission to delete another users resource', function () {
    createAcademicResourceServiceTestSchema();
    [$resource, $attachment] = publishedResourceWithAttachment();

    $user = Mockery::mock(User::class)->makePartial();
    $user->user_id = 99;
    $user->shouldReceive('hasPermission')
        ->with('content.publish_own')
        ->andReturn(true);
    $user->shouldReceive('hasPermission')
        ->with('content.publish_any')
        ->andReturn(true);

    mock(CloudinaryStorageService::class)
        ->shouldReceive('delete')
        ->once()
        ->with($attachment->storage_key, 'pdf');

    $result = app(AcademicResourceService::class)->delete($resource->content_id, $user);

    expect($result['deleted'])->toBeTrue();
});

it('keeps a soft-deleted resource inaccessible when Cloudinary cleanup fails', function () {
    createAcademicResourceServiceTestSchema();
    [$resource, $attachment, $content] = publishedResourceWithAttachment();

    $user = Mockery::mock(User::class)->makePartial();
    $user->user_id = 15;
    $user->shouldReceive('hasPermission')->andReturn(true);

    mock(CloudinaryStorageService::class)
        ->shouldReceive('delete')
        ->once()
        ->with($attachment->storage_key, 'pdf')
        ->andThrow(new RuntimeException('Cloudinary failure'));

    $result = app(AcademicResourceService::class)->delete($resource->content_id, $user);

    expect($result['deleted'])->toBeTrue()
        ->and($result['storage_cleanup_pending'])->toBeTrue()
        ->and(ContentItem::withTrashed()->findOrFail($content->content_id)->trashed())->toBeTrue();
});

it('keeps academic resource listing and detail endpoints available', function () {
    createAcademicResourceServiceTestSchema();
    [$resource, $attachment] = publishedResourceWithAttachment();

    AcademicResourceVersion::create([
        'content_id' => $resource->content_id,
        'version_no' => 1,
        'attachment_id' => $attachment->attachment_id,
        'uploaded_by' => 15,
    ]);

    $this->getJson('/api/v1/resources')
        ->assertOk()
        ->assertJsonPath('data.data.0.content_id', $resource->content_id);

    $this->getJson("/api/v1/resources/{$resource->content_id}")
        ->assertOk()
        ->assertJsonPath('data.content_id', $resource->content_id);
});
