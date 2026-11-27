<?php

namespace App\Services\Admin;

use App\Models\User;
use App\Services\DatabaseActorContext;
use Illuminate\Support\Facades\DB;

class AdminSettingsService
{
    public function __construct(
        private DatabaseActorContext $actorContext
    ) {}

    public function list(): array
    {
        return DB::table('site_settings')
            ->orderBy('setting_key')
            ->get()
            ->map(fn (object $setting): array => $this->formatSetting($setting))
            ->all();
    }

    public function find(string $key): ?array
    {
        $setting = DB::table('site_settings')
            ->where('setting_key', $key)
            ->first();

        return $setting ? $this->formatSetting($setting) : null;
    }

    public function update(string $key, mixed $settingValue, User $user): ?array
    {
        $existing = DB::table('site_settings')
            ->where('setting_key', $key)
            ->first();

        if (! $existing) {
            return null;
        }

        $this->actorContext->set($user);

        try {
            DB::table('site_settings')
                ->where('setting_key', $key)
                ->update([
                    'setting_value' => json_encode(
                        $settingValue,
                        JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR
                    ),
                    'updated_by' => $user->user_id,
                ]);

            return $this->find($key);
        } finally {
            $this->actorContext->clear();
        }
    }

    private function formatSetting(object $setting): array
    {
        return [
            'setting_key' => $setting->setting_key,
            'setting_value' => json_decode(
                (string) $setting->setting_value,
                true,
                512,
                JSON_THROW_ON_ERROR
            ),
            'description' => $setting->description,
            'is_public' => (bool) $setting->is_public,
            'updated_by' => $setting->updated_by ? (int) $setting->updated_by : null,
            'updated_at' => $setting->updated_at,
        ];
    }
}
