<?php

namespace App\Http\Requests\Groups;

use Illuminate\Foundation\Http\FormRequest;

class StoreGroupJoinRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasPermission('groups.join') ?? false;
    }

    public function rules(): array
    {
        return [
            'message' => ['nullable', 'string', 'max:1500'],
        ];
    }
}