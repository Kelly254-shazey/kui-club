<?php

namespace App\Http\Requests\Discussions;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ModerateDiscussionContentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasPermission('moderation.review') ?? false;
    }

    public function rules(): array
    {
        return [
            'action' => [
                'required',
                Rule::in([
                    'approve',
                    'restrict',
                    'remove',
                    'restore',
                    'reject',
                    'hide',
                    'unhide',
                ]),
            ],
            'report_id' => [
                'nullable',
                'integer',
                'exists:content_reports,content_report_id',
            ],
            'notes' => [
                'nullable',
                'string',
                'max:2000',
            ],
        ];
    }
}
