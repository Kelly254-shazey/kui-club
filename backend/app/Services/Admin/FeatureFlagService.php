<?php

namespace App\Services\Admin;

use App\Models\User;
use App\Services\DatabaseActorContext;
use Illuminate\Support\Facades\DB;

class FeatureFlagService
{
    public function __construct(
        private DatabaseActorContext $actorContext
    ) {}

    public function list(): array
    {
        return DB::table('feature_flags')
            ->orderBy('feature_key')
            ->get()
            ->map(fn (object $flag): array => $this->formatFlag($flag))
            ->all();
    }

    public function find(string $key): ?array
    {
        $flag = DB::table('feature_flags')
            ->where('feature_key', $key)
            ->first();

        return $flag ? $this->formatFlag($flag) : null;
    }

    public function update(string $key, array $data, User $user): ?array
    {
        $existing = DB::table('feature_flags')
            ->where('feature_key', $key)
            ->first();

        if (! $existing) {
            return null;
        }

        $updates = ['updated_by' => $user->user_id];

        if (array_key_exists('is_enabled', $data)) {
            $updates['is_enabled'] = $data['is_enabled'];
        }

        if (array_key_exists('rollout_percent', $data)) {
            $updates['rollout_percent'] = $data['rollout_percent'];
        }

        $this->actorContext->set($user);

        try {
            DB::table('feature_flags')
                ->where('feature_key', $key)
                ->update($updates);

            return $this->find($key);
        } finally {
            $this->actorContext->clear();
        }
    }

    private function formatFlag(object $flag): array
    {
        return [
            'feature_key' => $flag->feature_key,
            'description' => $flag->description,
            'is_enabled' => (bool) $flag->is_enabled,
            'rollout_percent' => (int) $flag->rollout_percent,
            'updated_by' => $flag->updated_by ? (int) $flag->updated_by : null,
            'updated_at' => $flag->updated_at,
        ];
    }
}
