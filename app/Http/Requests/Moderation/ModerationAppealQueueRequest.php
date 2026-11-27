<?php

namespace App\Http\Requests\Moderation;

use Illuminate\Foundation\Http\FormRequest;

class ModerationAppealQueueRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null
            && $this->user()->hasPermission('moderation.review');
    }

    public function rules(): array
    {
        return [
            'status' => ['nullable', 'in:submitted,under_review'],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ];
    }
}