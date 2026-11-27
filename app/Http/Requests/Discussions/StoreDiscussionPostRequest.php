<?php

namespace App\Http\Requests\Discussions;

use Illuminate\Foundation\Http\FormRequest;

class StoreDiscussionPostRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasPermission('forum.create') ?? false;
    }

    public function rules(): array
    {
        return [
            'post_body' => ['required', 'string'],
            'parent_post_id' => [
                'nullable',
                'integer',
                'exists:discussion_posts,content_id',
            ],
        ];
    }
}