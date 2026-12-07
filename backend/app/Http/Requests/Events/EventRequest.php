<?php

namespace App\Http\Requests\Events;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class EventRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()?->hasPermission('events.manage') ?? false;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:300'],

            'description' => ['nullable', 'string'],

            'event_type' => [
                'required',
                'in:hackathon,coding_night,workshop,seminar,talk,competition,group_discussion,forum,other'
            ],

            'starts_at' => ['required', 'date', 'after:now'],

            'ends_at' => ['required', 'date', 'after:starts_at'],

            'venue' => ['nullable', 'string', 'max:300'],

            'meeting_url' => ['nullable', 'url', 'max:1000'],

            'organizer_name' => ['nullable', 'string', 'max:180'],

            'visibility' => [
                'required',
                'in:public,members,private'
            ],

            'registration_enabled' => ['required', 'boolean'],

            'capacity' => [
                'nullable',
                'integer',
                'min:1'
            ],

            'registration_opens_at' => ['nullable', 'date'],

            'registration_closes_at' => [
                'nullable',
                'date',
                'after_or_equal:registration_opens_at'
            ],
        ];
    }
}
