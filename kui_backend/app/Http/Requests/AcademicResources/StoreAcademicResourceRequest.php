<?php

namespace App\Http\Requests\AcademicResources;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\Validator;

class StoreAcademicResourceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'title' => [
                'required',
                'string',
                'max:300',
            ],

            'description' => [
                'nullable',
                'string',
            ],

            'category_id' => [
                'required',
                'integer',
                'exists:resource_categories,category_id',
            ],

            'course_unit_id' => [
                'nullable',
                'integer',
                'exists:course_units,course_unit_id',
            ],

            'academic_term_id' => [
                'nullable',
                'integer',
                'exists:academic_terms,academic_term_id',
            ],

            'resource_type' => [
                'required',
                'in:lecture_note,past_paper,journal,tutorial,practical,video_tutorial,reference,other',
            ],

            'publication_year' => [
                'nullable',
                'integer',
                'min:1',
                'max:9999',
            ],

            'external_url' => [
                'nullable',
                'required_without:file',
                'url',
                'max:1000',
            ],

            'file' => [
                'required_without:external_url',
                'file',
                'mimes:pdf,doc,docx,ppt,pptx,xls,xlsx,mp4',
            ],

            'sharing_policy' => [
                'required',
                'in:club_approved,author_owned,licensed,restricted',
            ],

            'copyright_note' => [
                'nullable',
                'string',
                'max:1000',
            ],

            'change_summary' => [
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

            if (!$file instanceof UploadedFile || !$file->isValid()) {
                return;
            }

            $extension = strtolower($file->guessExtension() ?? '');

            if (!in_array($extension, [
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
