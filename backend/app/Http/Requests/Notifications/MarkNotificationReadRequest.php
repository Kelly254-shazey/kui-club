<?php

namespace App\Http\Requests\Notifications;

use Illuminate\Foundation\Http\FormRequest;

class MarkNotificationReadRequest extends FormRequest
{
    public function authorize(): bool
    {
        // The route's auth:sanctum middleware handles authentication.
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [];
    }
}