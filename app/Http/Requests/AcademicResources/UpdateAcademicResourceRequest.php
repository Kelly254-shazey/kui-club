<?php

namespace App\Http\Requests\AcademicResources;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\Validator;

class UpdateAcademicResourceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'title' => ['sometimes', 'required', 'string', 'max:300'],
            'description' => ['sometimes', 'nullable', 'string'],

            'category_id' => [
                'sometimes',
                'required',
                'integer',
                'exists:resource_categories,category_id',
            ],

            'course_unit_id' => [
                'sometimes',
                'nullable',
                'integer',
                'exists:course_units,course_unit_id',
            ],

            'academic_term_id' => [
                'sometimes',
                'nullable',
                'integer',
                'exists:academic_terms,academic_term_id',
            ],

            'resource_type' => [
                'sometimes',
                'required',
                'in:lecture_note,past_paper,journal,tutorial,practical,video_tutorial,reference,other',
            ],

            'publication_year' => [
                'sometimes',
                'nullable',
                'integer',
                'min:1',
                'max:9999',
            ],

            'external_url' => [
                'sometimes',
                'nullable',
                'url',
                'max:1000',
            ],

            'file' => [
                'sometimes',
                'file',
                'mimes:pdf,doc,docx,ppt,pptx,xls,xlsx,mp4',
            ],

            'change_summary' => [
                'sometimes',
                'nullable',
                'string',
                'max:1000',
            ],

            'sharing_policy' => [
                'sometimes',
                'required',
                'in:club_approved,author_owned,licensed,restricted',
            ],

            'copyright_note' => [
                'sometimes',
                'nullable',
                'string',
                'max:1000',
            ],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator) {
            $file = $this->file('file');

            if (! $file instanceof UploadedFile || ! $file->isValid()) {
                return;
            }

            $extension = strtolower($file->guessExtension() ?? '');

            if (! in_array($extension, [
                'pdf', 'doc', 'docx', 'ppt',
                'pptx', 'xls', 'xlsx', 'mp4',
            ], true)) {
                return;
            }

            $maxSize = $extension === 'mp4'
                ? 100 * 1024 * 1024
                : 20 * 1024 * 1024;

            if ($file->getSize() > $maxSize) {
                $limit = $extension === 'mp4'
                    ? '100 MB'
                    : '20 MB';

                $validator->errors()->add(
                    'file',
                    "The uploaded file must not exceed {$limit}."
                );
            }
        });
    }
}
