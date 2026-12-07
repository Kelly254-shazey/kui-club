<?php

namespace App\Http\Requests\Admin;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UpdateFeatureFlagRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'is_enabled' => [
                'required_without:rollout_percent',
                'boolean',
            ],
            'rollout_percent' => [
                'required_without:is_enabled',
                'integer',
                'min:0',
                'max:100',
            ],
        ];
    }
}
