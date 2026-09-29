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

    'spartan' => [
        'area_name' => 'Sulawesi Tengah',
        'area_code' => '29_sulteng',
        'data_url' => env('SPARTAN_DATA_URL', 'https://dataweb.bmkg.go.id/cuaca/spartan'),
        'source_url' => env('SPARTAN_SOURCE_URL', 'https://spartan.bmkg.go.id/StaticData#4.11/-0.4/113.85'),
    ],

    'backup' => [
        'database_dump_binary' => env('DATABASE_DUMP_BINARY', 'mysqldump'),
    ],

    'bmkg' => [
        'weather_forecast_url' => env('BMKG_WEATHER_FORECAST_URL', 'https://data.bmkg.go.id/DataMKG/MEWS/DigitalForecast/DigitalForecast-SulawesiTengah.xml'),
        'aviation_url' => env('BMKG_AVIATION_URL', 'https://web-aviation.bmkg.go.id/api/v1'),
        'aviation_token' => env('BMKG_AVIATION_API_TOKEN'),
    ],

];
