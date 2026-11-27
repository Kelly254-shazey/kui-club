<?php

namespace App\Http\Requests\Events;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class EventUpdateRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'title' => ['sometimes', 'required', 'string', 'max:300'],
            'description' => ['sometimes', 'nullable', 'string'],
            'event_type' => [
                'sometimes',
                'required',
                'in:hackathon,coding_night,workshop,seminar,talk,competition,group_discussion,forum,other'
            ],
            'starts_at' => ['sometimes', 'required', 'date'],
            'ends_at' => ['sometimes', 'required', 'date', 'after:starts_at'],
            'venue' => ['sometimes', 'nullable', 'string', 'max:300'],
            'meeting_url' => ['sometimes', 'nullable', 'url', 'max:1000'],
            'organizer_name' => ['sometimes', 'nullable', 'string', 'max:180'],
            'visibility' => ['sometimes', 'required', 'in:public,members,private'],
            'registration_enabled' => ['sometimes', 'required', 'boolean'],
            'capacity' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'registration_opens_at' => ['sometimes', 'nullable', 'date'],
            'registration_closes_at' => ['sometimes', 'nullable', 'date'],
        ];
    }
}
