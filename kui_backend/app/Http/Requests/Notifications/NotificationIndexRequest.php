<?php

namespace App\Http\Requests\Notifications;

use Illuminate\Foundation\Http\FormRequest;

class NotificationIndexRequest extends FormRequest
{
    /**
     * Only authenticated users can access their notifications.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Validate notification listing query parameters.
     */
    public function rules(): array
    {
        return [
            // Number of notifications returned per page.
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:50'],

            // Use 1 to retrieve unread notifications and 0 for all.
            'unread' => ['sometimes', 'in:0,1'],
        ];
    }
}
