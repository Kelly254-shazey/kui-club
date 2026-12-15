<?php

use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

it('exposes only active departments eligible for the current registration policy', function (): void {
    Schema::create('departments', function (Blueprint $table): void {
        $table->id('department_id');
        $table->string('department_code');
        $table->string('department_name');
        $table->boolean('is_active');
    });
    DB::table('departments')->insert([
        ['department_code' => 'COM', 'department_name' => 'Department A', 'is_active' => true],
        ['department_code' => 'BIT', 'department_name' => 'Department B', 'is_active' => false],
        ['department_code' => 'CIS', 'department_name' => 'Old department', 'is_active' => true],
        ['department_code' => 'OTHERS', 'department_name' => 'Others', 'is_active' => true],
    ]);

    $this->getJson('/api/v1/departments')
        ->assertOk()
        ->assertJsonCount(2, 'data')
        ->assertJsonPath('data.0.department_code', 'COM')
        ->assertJsonPath('data.1.department_code', 'OTHERS')
        ->assertJsonMissing(['department_code' => 'BIT'])
        ->assertJsonMissing(['department_code' => 'CIS']);
});
