<?php

namespace App\Http\Requests\Moderation;

use Illuminate\Foundation\Http\FormRequest;

class DecideModerationAppealRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null
            && $this->user()->hasPermission('moderation.review');
    }

    public function rules(): array
    {
        return [
            'decision' => ['required', 'string', 'in:upheld,overturned'],
            'decision_note' => ['nullable', 'string', 'max:2000'],
        ];
    }
}