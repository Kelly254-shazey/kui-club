<?php

use App\Models\User;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Laravel\Sanctum\Sanctum;

it('shows only available clean media on project detail and media endpoints', function (): void {
    Schema::create('users', function (Blueprint $t): void { $t->id('user_id'); $t->string('display_name'); });
    Schema::create('content_items', function (Blueprint $t): void {
        $t->id('content_id'); $t->unsignedBigInteger('owner_id'); $t->string('content_type');
        $t->string('lifecycle_status'); $t->string('visibility'); $t->timestamps(); $t->softDeletes();
    });
    Schema::create('projects', function (Blueprint $t): void {
        $t->unsignedBigInteger('content_id')->primary(); $t->string('project_title');
        $t->string('short_description')->nullable(); $t->string('full_description')->nullable();
        $t->string('source_code_url')->nullable(); $t->string('demonstration_url')->nullable();
        $t->boolean('collaboration_open')->default(false); $t->boolean('seeking_testers')->default(false);
        $t->string('project_status');
    });
    Schema::create('technologies', function (Blueprint $t): void { $t->id('technology_id'); $t->string('technology_name'); $t->string('technology_category')->nullable(); });
    Schema::create('project_technologies', function (Blueprint $t): void { $t->unsignedBigInteger('project_id'); $t->unsignedBigInteger('technology_id'); $t->string('proficiency_note')->nullable(); });
    Schema::create('content_attachments', function (Blueprint $t): void {
        $t->id('attachment_id'); $t->string('original_filename'); $t->string('mime_type');
        $t->integer('byte_size'); $t->string('scan_status'); $t->string('storage_status');
        $t->string('file_extension')->nullable(); $t->string('media_role')->nullable(); $t->timestamp('deleted_at')->nullable();
    });
    Schema::create('project_media', function (Blueprint $t): void {
        $t->id('project_media_id'); $t->unsignedBigInteger('project_id'); $t->unsignedBigInteger('attachment_id');
        $t->string('caption')->nullable(); $t->integer('sort_order')->default(0); $t->timestamp('created_at')->nullable();
    });
    DB::table('users')->insert(['user_id' => 1, 'display_name' => 'Test user']);
    DB::table('content_items')->insert(['content_id' => 2, 'owner_id' => 1, 'content_type' => 'project', 'lifecycle_status' => 'published', 'visibility' => 'public']);
    DB::table('projects')->insert(['content_id' => 2, 'project_title' => 'Test project', 'project_status' => 'showcase']);
    foreach ([['clean', 'available', null], ['pending', 'available', null], ['quarantined', 'available', null], ['clean', 'deleted', null], ['clean', 'available', '2026-01-01 00:00:00'], ['not_required', 'available', null]] as $index => [$scan, $storage, $deleted]) {
        $id = $index + 1;
        DB::table('content_attachments')->insert(['attachment_id' => $id, 'original_filename' => "attachment-$id.png", 'mime_type' => 'image/png', 'byte_size' => 12, 'scan_status' => $scan, 'storage_status' => $storage, 'deleted_at' => $deleted]);
        DB::table('project_media')->insert(['project_id' => 2, 'attachment_id' => $id]);
    }
    $user = new User;
    $user->setRawAttributes(['user_id' => 1, 'account_status' => 'active', 'email_verified_at' => '2026-01-01 00:00:00']);
    Sanctum::actingAs($user);

    $this->getJson('/api/v1/projects/2')->assertOk()->assertJsonCount(1, 'data.media')->assertJsonPath('data.media.0.attachment.filename', 'attachment-1.png');
    $this->getJson('/api/v1/projects/2/media')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.attachment.original_filename', 'attachment-1.png');
});
