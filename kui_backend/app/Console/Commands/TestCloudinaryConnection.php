<?php

namespace App\Console\Commands;

use Cloudinary\Cloudinary;
use Illuminate\Console\Command;
use Throwable;

class TestCloudinaryConnection extends Command
{
    protected $signature = 'cloudinary:test';

    protected $description = 'Test the Cloudinary connection';

    public function handle(): int
    {
        try {
            $cloudinary = new Cloudinary([
                'cloud' => [
                    'cloud_name' => config('cloudinary.cloud_name'),
                    'api_key' => config('cloudinary.api_key'),
                    'api_secret' => config('cloudinary.api_secret'),
                ],
                'url' => [
                    'secure' => true,
                ],
            ]);

            $result = $cloudinary->adminApi()->ping();

            $this->info('Cloudinary connection successful!');

            $this->line('Response: '.json_encode($result));

            return self::SUCCESS;

        } catch (Throwable $exception) {
            $this->error('Cloudinary connection failed.');

            $this->line($exception->getMessage());

            return self::FAILURE;
        }
    }
}
