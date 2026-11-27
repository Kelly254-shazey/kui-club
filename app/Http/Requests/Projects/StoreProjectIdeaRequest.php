<?php

namespace App\Http\Requests\Projects;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreProjectIdeaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'idea_title' => [
                'required',
                'string',
                'max:300',
            ],

            'problem_statement' => [
                'required',
                'string',
            ],

            'proposed_solution' => [
                'required',
                'string',
            ],

            'description' => [
                'nullable',
                'string',
            ],

            'desired_team_size' => [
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
