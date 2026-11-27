<?php

namespace App\Http\Requests\Discussions;

use Illuminate\Foundation\Http\FormRequest;

class UpdateDiscussionPostRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'post_body' => ['required', 'string'],
        ];
    }
}