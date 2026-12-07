<?php

namespace App\Http\Requests\Projects;

use Illuminate\Foundation\Http\FormRequest;

class UpdateProjectIdeaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'idea_title' => [
                'sometimes',
                'required',
                'string',
                'max:300',
            ],

            'problem_statement' => [
                'sometimes',
                'required',
                'string',
            ],

            'proposed_solution' => [
                'sometimes',
                'required',
                'string',
            ],

            'description' => [
                'sometimes',
                'nullable',
                'string',
            ],

            'desired_team_size' => [
                'sometimes',
                'nullable',
                'integer',
                'min:1',
                'max:65535',
            ],

            'skills' => [
                'sometimes',
                'array',
            ],

            'skills.*.skill_name' => [
                'required',
                'string',
                'max:100',
                'distinct:ignore_case',
            ],

            'skills.*.required_level' => [
                'nullable',
                'in:beginner,intermediate,advanced,expert',
            ],

            'skills.*.is_mandatory' => [
                'sometimes',
                'boolean',
            ],

            'technologies' => [
                'sometimes',
                'array',
            ],

            'technologies.*' => [
                'required',
                'string',
                'max:100',
                'distinct:ignore_case',
            ],
        ];
    }
}
