<?php

namespace App\Http\Requests\Users;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PreferenceRequest extends FormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'locale' => [
                'sometimes',
                'string',
                'max:16',
            ],

            'timezone_name' => [
                'sometimes',
                'string',
                'timezone',
                'max:64',
            ],

            'email_notifications_enabled' => [
                'sometimes',
                'boolean',
            ],

            'in_app_notifications_enabled' => [
                'sometimes',
                'boolean',
            ],

            'digest_frequency' => [
                'sometimes',
                'string',
                Rule::in(['immediate', 'daily', 'weekly', 'none']),
            ],
        ];
    }
}
