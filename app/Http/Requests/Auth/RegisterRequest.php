<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class RegisterRequest extends FormRequest
{
    private const REGISTRATION_PATTERN = '/\A([a-z][a-z0-9]{0,29})\/([0-9]{4})\/([0-9]{2})\z/';

    protected function prepareForValidation(): void
    {
        $email = $this->input('email');
        $registrationNo = $this->input('registration_no');
        $email = is_string($email) ? strtolower(trim($email)) : $email;
        $registrationNo = is_string($registrationNo) ? strtolower(trim($registrationNo)) : $registrationNo;
        $departmentId = null;

        if (is_string($registrationNo) && preg_match(self::REGISTRATION_PATTERN, $registrationNo, $matches)) {
            $code = match ($matches[1]) {
                'com' => 'COM',
                'bit' => 'BIT',
                default => 'OTHERS',
            };
            $departmentId = DB::table('departments')->where('department_code', $code)
                ->where('is_active', true)->value('department_id');
        }

        $this->merge([
            'email' => $email,
            'registration_no' => $registrationNo,
            'department_id' => $departmentId,
        ]);
    }

    public function rules(): array
    {
        return [
            'registration_no' => ['required', 'string', 'max:40', 'regex:'.self::REGISTRATION_PATTERN, Rule::unique('users', 'registration_no')],
            'email' => ['required', 'email', 'max:254', Rule::unique('users', 'email')],
            'password' => 'required|string|min:8|confirmed',
            'first_name' => 'required|string|max:100',
            'last_name' => 'required|string|max:100',
            'department_id' => ['nullable', 'integer', Rule::exists('departments', 'department_id')->where('is_active', true)],
        ];
    }

    public function messages(): array
    {
        return [
            'registration_no.regex' => 'Registration number must have a letter or alphanumeric prefix followed by four digits and two digits, separated by slashes.',
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                if ($this->input('department_id') === null) {
                    $validator->errors()->add('department_id', 'Your registration category is not configured. Please contact the club.');

                    return;
                }

                preg_match(self::REGISTRATION_PATTERN, $this->input('registration_no'), $matches);
                $expectedEmail = $matches[1].$matches[2].$matches[3].'@student.kibu.ac.ke';
                if ($this->input('email') !== $expectedEmail) {
                    $validator->errors()->add('email', 'Your student email must match your registration number and use the student.kibu.ac.ke domain.');
                }
            },
        ];
    }
}
