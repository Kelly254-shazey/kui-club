<?php

namespace App\Http\Requests\Users;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class ProfileRequest extends FormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'first_name' => ['sometimes', 'nullable', 'string', 'max:100'],
            'last_name' => ['sometimes', 'nullable', 'string', 'max:100'],
            'bio' => ['sometimes', 'nullable', 'string', 'max:1000'],

            'avatar_storage_key' => [
                'sometimes', 'nullable', 'string', 'max:500',
            ],

            'website_url' => [
                'sometimes', 'nullable', 'url', 'max:500',
            ],

            'github_url' => [
                'sometimes', 'nullable', 'url', 'max:500',
            ],

            'linkedin_url' => [
                'sometimes', 'nullable', 'url', 'max:500',
            ],

            'portfolio_url' => [
                'sometimes', 'nullable', 'url', 'max:500',
            ],

            'interests' => [
                'sometimes', 'nullable', 'array', 'max:20',
            ],

            'interests.*' => [
                'string', 'max:50',
            ],
        ];
    }
}
