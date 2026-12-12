<?php

namespace App\Http\Requests\Notifications;

use Illuminate\Foundation\Http\FormRequest;

class UpdateNotificationPreferencesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'preferences' => ['required', 'array', 'min:1'],

            'preferences.*.notification_type' => [
                'required',
                'string',
                'max:60',
            ],

            'preferences.*.channel' => [
                'required',
                'string',
                'in:in_app,email,sms,push',
            ],

            'preferences.*.is_enabled' => [
                'required',
                'boolean',
            ],
        ];
    }

/*Perform additional validation after the basic field rules.
 Ensures the request does not contain duplicate
  notification_type and channel combinations.
 */
    public function after(): array
    {
        return [
            function ($validator) {
                $preferences = $this->input('preferences', []);

                $seen = [];

                foreach ($preferences as $index => $preference) {
                    if (
                        !isset($preference['notification_type']) ||
                        !isset($preference['channel'])
                    ) {
                        continue;
                    }

                    $key = $preference['notification_type']
                        . '|'
                        . $preference['channel'];

                    if (isset($seen[$key])) {
                        $validator->errors()->add(
                            "preferences.{$index}.channel",
                            'Duplicate notification type and channel combination.'
                        );
                    }

                    $seen[$key] = true;
                }
            },
        ];
    }
}