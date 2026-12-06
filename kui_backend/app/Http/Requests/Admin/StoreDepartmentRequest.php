<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class StoreDepartmentRequest extends FormRequest
{
    /**
     * Authorization is handled by route middleware.
     */
    public function authorize(): bool
    {
        return true;
    }

    
    //Normalize department values before validation.
    protected function prepareForValidation(): void
    {
        $this->merge([
            'department_code' => strtoupper(
                trim((string) $this->input('department_code', ''))
            ),
            'department_name' => trim(
                (string) $this->input('department_name', '')
            ),
        ]);
    }

    public function rules(): array
    {
        return [
            'department_code' => [
                'required',
                'string',
                'max:30',
                'unique:departments,department_code',
            ],

            'department_name' => [
                'required',
                'string',
                'max:150',
                'unique:departments,department_name',
            ],
        ];
    }
}
