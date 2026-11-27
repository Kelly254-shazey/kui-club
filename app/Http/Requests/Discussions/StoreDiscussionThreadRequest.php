<?php

namespace App\Http\Requests\Discussions;

use Illuminate\Foundation\Http\FormRequest;

class StoreDiscussionThreadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasPermission('forum.create') ?? false;
    }

    public function rules(): array
    {
        return [
            'thread_title' => ['required', 'string', 'max:300'],
            'thread_description' => ['nullable', 'string'],
            'thread_type' => ['required', 'in:forum,group'],
            'group_id' => ['required_if:thread_type,group', 'nullable', 'integer', 'exists:coding_groups,group_id'],
        ];
    }
}