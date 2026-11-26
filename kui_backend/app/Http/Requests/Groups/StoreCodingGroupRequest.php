<?php

namespace App\Http\Requests\Groups;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCodingGroupRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasPermission('groups.create') ?? false;
    }

    public function rules(): array
    {
        return [
            'group_name' => ['required', 'string', 'max:180'],
            'slug' => [
                'required',
                'string',
                'max:200',
                'alpha_dash',
                'unique:coding_groups,slug',
            ],
            'objective' => ['required', 'string'],
            'description' => ['nullable', 'string'],
            'team_size_limit' => ['required', 'integer', 'min:1', 'max:65535'],
            'visibility' => [
                'required',
                Rule::in(['public', 'members', 'private']),
            ],
        ];
    }
}