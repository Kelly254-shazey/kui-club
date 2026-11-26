<?php

namespace App\Http\Requests\Groups;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TransferGroupLeadershipRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'new_leader_id' => [
                'required',
                'integer',
                'exists:users,user_id',
                Rule::notIn([$this->user()->user_id]),
            ],
        ];
    }
}