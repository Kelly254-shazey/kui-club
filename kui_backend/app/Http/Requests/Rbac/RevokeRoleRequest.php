<?php

namespace App\Http\Requests\Rbac;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class RevokeRoleRequest extends FormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'user_role_id' => [
                'required',
                'integer',
                'exists:user_roles,user_role_id',
            ],
            'reason' => [
                'required',
                'string',
                'max:500',
            ],
        ];
    }
}
