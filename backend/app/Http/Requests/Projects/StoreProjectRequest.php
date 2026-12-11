<?php

namespace App\Http\Requests\Projects;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class StoreProjectRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'technologies' => ['sometimes', 'array', 'max:30'],

            'technologies.*' => ['required', 'string', 'max:100', 'distinct:ignore_case'],
            'project_title' => ['required', 'string', 'max:300'],
            'short_description' => ['nullable', 'string', 'max:1000'],
            'full_description' => ['nullable', 'string'],
            'source_code_url' => ['nullable', 'url', 'max:1000'],
            'demonstration_url' => ['nullable', 'url', 'max:1000'],
            'collaboration_open' => ['sometimes', 'boolean'],
            'seeking_testers' => ['sometimes', 'boolean'],
        ];
    }
}
