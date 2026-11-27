<?php

namespace App\Http\Requests\AcademicResources;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AcademicResourcesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'search' => ['sometimes', 'string', 'max:300'],

            'category_id' => [
                'sometimes',
                'integer',
                'exists:resource_categories,category_id',
            ],

            'course_unit_id' => [
                'sometimes',
                'integer',
                'exists:course_units,course_unit_id',
            ],

            'academic_term_id' => [
                'sometimes',
                'integer',
                'exists:academic_terms,academic_term_id',
            ],

            'resource_type' => [
                'sometimes',
                Rule::in([
                    'lecture_note',
                    'past_paper',
                    'journal',
                    'tutorial',
                    'practical',
                    'video_tutorial',
                    'reference',
                    'other',
                ]),
            ],

            'publication_year' => [
                'sometimes',
                'integer',
                'min:1',
            ],

            'per_page' => [
                'sometimes',
                'integer',
                'min:1',
                'max:50',
            ],
        ];
    }
}
