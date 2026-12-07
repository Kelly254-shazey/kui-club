<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateDepartmentRequest extends FormRequest
{
    /**
     * Authorization is handled by route middleware.
     */
    public function authorize(): bool
    {
        return true;
    }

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
        $departmentId = $this->route('departmentId');

        return [
            'department_code' => [
                'required',
                'string',
                'max:30',
                Rule::unique('departments', 'department_code')
                    ->ignore($departmentId, 'department_id'),
            ],

            'department_name' => [
                'required',
                'string',
                'max:150',
                Rule::unique('departments', 'department_name')
                    ->ignore($departmentId, 'department_id'),
            ],
        ];
    }
}
