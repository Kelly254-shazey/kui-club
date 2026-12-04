<?php

namespace App\Http\Requests\Auth;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class RegisterRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $email = $this->input('email');
        $registrationNo = $this->input('registration_no');

        $this->merge([
            'email' => is_string($email) ? strtolower(trim($email)) : $email,
            'registration_no' => is_string($registrationNo) ? strtolower(trim($registrationNo)) : $registrationNo,
        ]);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [

            'registration_no' => [
                'required',
                'string',
                'max:40',
                Rule::unique('users', 'registration_no'),
            ],
            'email' => [
                'required',
                'email',
                'max:254',
                Rule::unique('users', 'email'),
            ],
            'password' => 'required|string|min:8|confirmed',
            'first_name' => 'required|string|max:100',
            'last_name' => 'required|string|max:100',
            'department_id' => [
                'required',
                'integer',
                Rule::exists('departments', 'department_id'),
            ],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $department = DB::table('departments')
                    ->where('department_id', $this->input('department_id'))
                    ->first();

                if (! $department) {
                    return;
                }
                
                $departmentCode = strtolower($department->department_code);
                $emailMatch = [];

                if (! preg_match(
                    "#^({$departmentCode})([0-9]{4})([0-9]{2})@student\.kibu\.ac\.ke$#i",
                    $this->input('email'),
                    $emailMatch
                )) {
                    $validator->errors()->add(
                        'email',
                        "Email must follow the format" . $departmentCode . "...@student.kibu.ac.ke or bit...@student.kibu.ac.ke."
                    );

                    return;
                }

                $registrationMatch = [];

                if (! preg_match(
                    "#^({$departmentCode})/([0-9]{4})/([0-9]{2})$#i",
                    $this->input('registration_no'),
                    $registrationMatch
                )) {
                    $validator->errors()->add(
                        'registration_no',
                        "Registration number must follow the format" . $departmentCode . "/.../... or bit/.../..."
                    );

                    return;
                }

                

                if (
                    strtolower($emailMatch[1]) !== $departmentCode ||
                    strtolower($registrationMatch[1]) !== $departmentCode
                ) {
                    $validator->errors()->add(
                        'department_id',
                        'The email and registration number must match the selected department.'
                    );
                }

                if (
                    $emailMatch[2] !== $registrationMatch[2] ||
                    $emailMatch[3] !== $registrationMatch[3]
                ) {
                    $validator->errors()->add(
                        'registration_no',
                        'The email and registration number do not correspond.'
                    );
                }
            },
        ];
    }
}
