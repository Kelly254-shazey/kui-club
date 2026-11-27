<?php

namespace App\Http\Requests\Moderation;

use Illuminate\Foundation\Http\FormRequest;

class ModerateContentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null
            && $this->user()->hasPermission('moderation.review');
    }

    public function rules(): array
    {
        return [
            'content_id' => ['required', 'integer', 'min:1'],
            'report_id' => ['nullable', 'integer', 'min:1'],
            'action' => [
                'required',
                'string',
                'in:approve,restrict,remove,restore,reject,hide,unhide',
            ],
            'notes' => ['nullable', 'string', 'max:2000'],
        ];
    }
}