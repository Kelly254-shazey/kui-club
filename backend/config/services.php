<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'kui_payment' => [
        'provider' => env('KUI_PAYMENT_PROVIDER', 'unconfigured'),
        'webhook_token_secret' => env('KUI_WEBHOOK_TOKEN_SECRET'),
    ],

    
    'payhero' => [
        'base_url' => env(
            'PAYHERO_BASE_URL',
            'https://backend.payhero.co.ke/api/v2'
        ),

        'username' => env('PAYHERO_API_USERNAME'),
        'password' => env('PAYHERO_API_PASSWORD'),

        'channel_id' => env('PAYHERO_CHANNEL_ID'),

        'callback_url' => env('PAYHERO_CALLBACK_URL'),

        'timeout' => 30,
    ],

];
