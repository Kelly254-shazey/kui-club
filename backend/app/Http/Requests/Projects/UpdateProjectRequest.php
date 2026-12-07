<?php

namespace App\Http\Requests\Projects;

use Illuminate\Foundation\Http\FormRequest;

class UpdateProjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'technologies' => ['sometimes', 'array', 'max:30'],

            'technologies.*' => ['required', 'string', 'max:100', 'distinct:ignore_case'],
            'project_title' => ['sometimes', 'required', 'string', 'max:300'],
            'short_description' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'full_description' => ['sometimes', 'nullable', 'string'],
            'source_code_url' => ['sometimes', 'nullable', 'url', 'max:1000'],
            'demonstration_url' => ['sometimes', 'nullable', 'url', 'max:1000'],
            'collaboration_open' => ['sometimes', 'boolean'],
            'seeking_testers' => ['sometimes', 'boolean'],
            'project_status' => [
                'sometimes',
                'in:showcase,prototype,in_progress,completed,archived',
            ],
        ];
    }
}
