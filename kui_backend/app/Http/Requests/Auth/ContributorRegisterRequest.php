<?php

namespace App\Http\Requests\Auth;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class ContributorRegisterRequest extends FormRequest
{
    /**
     * Normalize the email address before validation.
     */
    protected function prepareForValidation(): void
    {
        $email = $this->input('email');

        $this->merge([
            'email' => is_string($email)
                ? strtolower(trim($email))
                : $email,
        ]);
    }

    
    public function rules(): array
    {
        return [
            'email' => [
                'required',
                'email',
                'max:254',
            ],

            'password' => [
                'required',
                'string',
                'min:8',
                'confirmed',
            ],

            'first_name' => [
                'required',
                'string',
                'max:100',
            ],

            'last_name' => [
                'required',
                'string',
                'max:100',
            ],
            'display_name' => [
                'nullable',
                'string',
                'max:100',
            ],
        ];
    }
}
