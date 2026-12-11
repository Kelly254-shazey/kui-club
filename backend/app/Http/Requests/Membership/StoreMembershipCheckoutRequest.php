<?php

namespace App\Http\Requests\Membership;

use Illuminate\Foundation\Http\FormRequest;

class StoreMembershipCheckoutRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'membership_plan_id' => [
                'required',
                'integer',
                'exists:membership_plans,membership_plan_id',
            ],

            'idempotency_key' => [
                'required',
                'string',
                'max:120',
            ],
            'phone_number' => [
                'required',
                'string',
                'max:16',
                'regex:/^(?:\+254|254|0)?[17]\d{8}$/',
            ],
        ];
    }
}
