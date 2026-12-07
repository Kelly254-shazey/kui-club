<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class ApproveTrustedContributorRequest extends FormRequest
{
    /**
     * Authorization is handled by the route permission middleware.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Validate the contributor account identifier.
     */
    public function rules(): array
    {
        return [
            'user_id' => [
                'required',
                'integer',
                'min:1',
                'exists:users,user_id',
            ],
        ];
    }
}
