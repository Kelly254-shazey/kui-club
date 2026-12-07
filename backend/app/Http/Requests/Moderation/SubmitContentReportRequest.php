<?php

namespace App\Http\Requests\Moderation;

use Illuminate\Foundation\Http\FormRequest;

class SubmitContentReportRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'content_id' => ['required', 'integer', 'min:1'],
            'reason_code' => [
                'required',
                'string',
                'in:copyright,spam,misinformation,harassment,personal_data,unsafe_file,incorrect_material,duplicate,other'
            ],
            'details' => ['nullable', 'string', 'max:2000'],
        ];
    }
}