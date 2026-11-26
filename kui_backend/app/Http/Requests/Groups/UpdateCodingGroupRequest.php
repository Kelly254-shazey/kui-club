<?php

namespace App\Http\Requests\Groups;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCodingGroupRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        $groupId = $this->route('groupId');

        return [
            'group_name' => ['sometimes', 'required', 'string', 'max:180'],
            'slug' => [
                'sometimes',
                'required',
                'string',
                'max:200',
                'alpha_dash',
                Rule::unique('coding_groups', 'slug')
                    ->ignore($groupId, 'group_id'),
            ],
            'objective' => ['sometimes', 'required', 'string'],
            'description' => ['sometimes', 'nullable', 'string'],
            'team_size_limit' => [
                'sometimes',
                'required',
                'integer',
                'min:1',
                'max:65535',
            ],
            'visibility' => [
                'sometimes',
                'required',
                Rule::in(['public', 'members', 'private']),
            ],
        ];
    }
}