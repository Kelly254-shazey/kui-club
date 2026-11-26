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
        ];
    }
}
