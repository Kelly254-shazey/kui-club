<?php

namespace App\Http\Requests\Academic;

use Illuminate\Foundation\Http\FormRequest;

class StoreEmailDomainPolicyRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Route middleware checks settings.manage.
        return true;
    }

    protected function prepareForValidation(): void
    {
        // Normalize the domain before validating and saving.
        if ($this->has('email_domain')) {
            $this->merge([
                'email_domain' => strtolower(trim(
                    (string) $this->input('email_domain')
                )),
            ]);
        }
    }

    public function rules(): array
    {
        return [
            'email_domain' => [
                'required',
                'string',
                'max:190',
                'not_regex:/@/',
            ],
            'department_id' => [
                'nullable',
                'integer',
                'exists:departments,department_id',
            ],
            'requires_registration_no' => [
                'sometimes',
                'boolean',
            ],
            'requires_manual_approval' => [
                'sometimes',
                'boolean',
            ],
            'policy_notes' => [
                'nullable',
                'string',
                'max:500',
            ],
        ];
    }
}
