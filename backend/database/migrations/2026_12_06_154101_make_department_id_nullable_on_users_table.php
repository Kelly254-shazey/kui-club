<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Allow users without an academic department,
     * such as trusted contributors.
     */
    public function up(): void
    {
        DB::statement(
            'ALTER TABLE users MODIFY department_id BIGINT UNSIGNED NULL'
        );
    }

    /**
     * Restore the NOT NULL constraint.
     * This rollback requires all users to have a department.
     */
    public function down(): void
    {
        // Prevent rollback if any users have no department assigned.
        if (DB::table('users')->whereNull('department_id')->exists()) {
            throw new RuntimeException(
                'Cannot rollback: some users have no department assigned.'
            );
        }

        DB::statement(
            'ALTER TABLE users MODIFY department_id BIGINT UNSIGNED NOT NULL'
        );
    }
};
