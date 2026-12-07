<?php

namespace App\Console\Commands;

use App\Services\CloudinaryStorageService;
use Illuminate\Console\Command;
use Illuminate\Http\UploadedFile;
use Throwable;

class TestCloudinaryUpload extends Command
{
    protected $signature = 'cloudinary:upload-test {path}';

    protected $description = 'Test uploading a file to Cloudinary';

    public function handle(
        CloudinaryStorageService $storage
    ): int {
        try {
            $path = $this->argument('path');

            if (! is_file($path)) {
                $this->error('Test file not found: '.$path);

                return self::FAILURE;
            }

            $file = new UploadedFile(
                $path,
                basename($path),
                mime_content_type($path),
                null,
                true
            );

            $result = $storage->upload($file);

            $this->info('Cloudinary upload successful!');

            $this->table(
                ['Field', 'Value'],
                [
                    ['Storage provider', $result['storage_provider']],
                    ['Storage key', $result['storage_key']],
                    ['Resource type', $result['resource_type']],
                    ['Filename', $result['original_filename']],
                    ['MIME type', $result['mime_type']],
                    ['File size', $result['byte_size']],
                ]
            );

            return self::SUCCESS;

        } catch (Throwable $exception) {
            $this->error('Upload failed.');
            $this->line($exception->getMessage());

            return self::FAILURE;
        }
    }
}
