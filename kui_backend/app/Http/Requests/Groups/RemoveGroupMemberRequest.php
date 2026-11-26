<?php

namespace App\Http\Requests\Groups;

use Illuminate\Foundation\Http\FormRequest;

class RemoveGroupMemberRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'member_user_id' => [
                'required',
                'integer',
                'exists:users,user_id',
            ],
        ];
    }
}
