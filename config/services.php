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
        'aviation_sigwx_url' => env('BMKG_AVIATION_SIGWX_URL', 'https://web-aviation.bmkg.go.id/web/sigwx_high_level.php'),
        'aviation_observation' => [
            'url' => env('BMKG_AVIATION_OBSERVATION_URL', 'https://web-aviation.bmkg.go.id/web/observation.php'),
            'airport_name' => env('BMKG_AVIATION_OBSERVATION_AIRPORT', 'Mutiara SIS Al-Jufri - Palu'),
            'airport_keywords' => ['mutiara', 'palu'],
            'timezone' => 'Asia/Makassar',
            'user_agent' => env('BMKG_AVIATION_OBSERVATION_USER_AGENT', 'WebBMKG-Palu/1.0 (stamet.mutiarapalu@bmkg.go.id)'),
        ],
        'aviation_imagery' => [
            'satelit' => [
                'urls' => [
                    'https://inderaja.bmkg.go.id/IMAGE/HIMA/H08_EH_Indonesia.png',
                    'http://inderaja.bmkg.go.id/IMAGE/HIMA/H08_EH_Indonesia.png',
                ],
                'content_type' => 'image/png',
            ],
            'radar' => [
                'urls' => ['https://inderaja.bmkg.go.id/Radar/Indonesia_ReflectivityQCComposite.png'],
                'content_type' => 'image/png',
            ],
        ],
    ],

    'seo' => [
        'google_site_verification' => env('GOOGLE_SITE_VERIFICATION'),
    ],

    'google_drive' => [
        'credentials' => env('GOOGLE_DRIVE_CREDENTIALS', env('GOOGLE_SHEETS_CREDENTIALS')),
        'peraturan_folder_id' => env('GOOGLE_DRIVE_PERATURAN_FOLDER_ID'),
    ],

    'google_sheets' => [
        'credentials' => env('GOOGLE_SHEETS_CREDENTIALS'),
        'spreadsheet_id' => env('GOOGLE_PTSP_SHEET_ID'),
        'write_enabled' => env('GOOGLE_SHEETS_WRITE_ENABLED', true),
        'show_diagnostics' => env('ADMIN_SHOW_DIAGNOSTICS', false),
        'public' => [
            'mode' => env('VITE_PTSP_MODE'),
            'fallback_form_url' => env('VITE_PTSP_GFORM_URL'),
            'sheet_url' => env('VITE_PTSP_SHEET_URL'),
            'kritik_mode' => env('VITE_KRITIK_MODE'),
            'kritik_form_url' => env('VITE_KRITIK_FORM_URL'),
            'kritik_sheet_url' => env('VITE_KRITIK_SHEET_TAB'),
        ],
        'statuses' => [
            'Baru',
            'Diverifikasi',
            'Billing dikirim',
            'Lunas',
            'Data dikirim',
            'Ditolak',
        ],
        'columns' => [
            'timestamp' => ['timestamp', 'waktu'],
            'email' => ['email', 'e-mail', 'alamat email', 'email address', 'surel'],
            'name' => ['nama', 'name'],
            'whatsapp' => ['whatsapp', 'what\'s app', 'nomor whatsapp', 'nomor wa', 'wa', 'nomor telepon', 'no hp', 'telepon', 'phone'],
            'status' => ['status'],
            'catatan' => ['catatan', 'keterangan'],
            'kode_billing' => ['kode billing', 'billing'],
            'tanggal_billing' => ['tanggal billing'],
            'diubah_oleh' => ['diubah oleh'],
            'diubah_pada' => ['diubah pada'],
            'edit_url' => ['link edit', 'edit url', 'url edit', 'tautan edit', 'link perbaikan', 'edit response'],
        ],
        'log_tab' => env('GOOGLE_PTSP_LOG_TAB', 'Log Perubahan'),
        'log_columns' => [
            'waktu' => ['waktu'],
            'admin' => ['admin'],
            'layanan' => ['layanan'],
            'kode_tiket' => ['kode tiket', 'tiket'],
            'dari' => ['dari'],
            'ke' => ['ke'],
            'catatan_singkat' => ['catatan singkat'],
        ],
        'contact_templates' => [
            'verified' => [
                'label' => 'Permohonan diterima/diverifikasi',
                'subject' => 'Permohonan {layanan} ({kode_tiket}) diterima',
                'body' => 'Halo {nama}, permohonan layanan {layanan} dengan kode tiket {kode_tiket} telah kami terima dan verifikasi.',
            ],
            'billing' => [
                'label' => 'Kode billing',
                'subject' => 'Kode billing permohonan {layanan} ({kode_tiket})',
                'body' => 'Halo {nama}, kode billing PNBP untuk permohonan layanan {layanan} ({kode_tiket}) adalah {kode_billing}. Silakan lakukan pembayaran melalui Simponi (ATM/Mobile Banking) sebelum batas waktu yang tertera pada kode billing, lalu konfirmasikan bukti pembayaran kepada petugas PTSP.',
            ],
            'paid' => [
                'label' => 'Pembayaran terkonfirmasi',
                'subject' => 'Pembayaran permohonan {layanan} ({kode_tiket}) terkonfirmasi',
                'body' => 'Halo {nama}, pembayaran untuk permohonan layanan {layanan} ({kode_tiket}) telah terkonfirmasi. Data sedang kami siapkan.',
            ],
            'sent' => [
                'label' => 'Data dikirim',
                'subject' => 'Data permohonan {layanan} ({kode_tiket}) dikirim',
                'body' => 'Halo {nama}, data untuk permohonan layanan {layanan} ({kode_tiket}) telah dikirimkan. Silakan periksa pesan/email Anda dan hubungi kami jika ada kendala.',
            ],
            'revision' => [
                'label' => 'Minta kelengkapan berkas',
                'subject' => 'Kelengkapan berkas permohonan {layanan} ({kode_tiket})',
                'body' => 'Halo {nama}, permohonan layanan {layanan} ({kode_tiket}) masih memerlukan kelengkapan/perbaikan berkas. {catatan}{link_edit}',
            ],
            'rejected' => [
                'label' => 'Permohonan tidak dapat diproses',
                'subject' => 'Pembaruan permohonan {layanan} ({kode_tiket})',
                'body' => 'Halo {nama}, mohon maaf permohonan layanan {layanan} ({kode_tiket}) belum dapat kami proses. {catatan}Silakan hubungi petugas PTSP BMKG Palu untuk informasi lebih lanjut.',
            ],
        ],
        'services' => [
            'data-akademik' => [
                'label' => 'Data Akademik',
                'form_env' => 'VITE_PTSP_LINK_DATA_AKADEMIK',
                'sheet_env' => 'VITE_PTSP_SHEET_TAB_DATA_AKADEMIK',
                'gid_env' => 'GOOGLE_PTSP_GID_DATA_AKADEMIK',
                'form_url' => env('VITE_PTSP_LINK_DATA_AKADEMIK'),
                'sheet_url' => env('VITE_PTSP_SHEET_TAB_DATA_AKADEMIK'),
                'gid' => env('GOOGLE_PTSP_GID_DATA_AKADEMIK'),
            ],
            'klimatologi' => [
                'label' => 'Klaim Asuransi',
                'form_env' => 'VITE_PTSP_LINK_KLIMATOLOGI',
                'sheet_env' => 'VITE_PTSP_SHEET_TAB_KLIMATOLOGI',
                'gid_env' => 'GOOGLE_PTSP_GID_KLIMATOLOGI',
                'form_url' => env('VITE_PTSP_LINK_KLIMATOLOGI'),
                'sheet_url' => env('VITE_PTSP_SHEET_TAB_KLIMATOLOGI'),
                'gid' => env('GOOGLE_PTSP_GID_KLIMATOLOGI'),
            ],
            'cuaca-pelayaran' => [
                'label' => 'Cuaca Pelayaran',
                'form_env' => 'VITE_PTSP_LINK_CUACA_PELAYARAN',
                'sheet_env' => 'VITE_PTSP_SHEET_TAB_CUACA_PELAYARAN',
                'gid_env' => 'GOOGLE_PTSP_GID_CUACA_PELAYARAN',
                'form_url' => env('VITE_PTSP_LINK_CUACA_PELAYARAN'),
                'sheet_url' => env('VITE_PTSP_SHEET_TAB_CUACA_PELAYARAN'),
                'gid' => env('GOOGLE_PTSP_GID_CUACA_PELAYARAN'),
            ],
            'cuaca-pelabuhan' => [
                'label' => 'Cuaca Pelabuhan',
                'form_env' => 'VITE_PTSP_LINK_CUACA_PELABUHAN',
                'sheet_env' => 'VITE_PTSP_SHEET_TAB_CUACA_PELABUHAN',
                'gid_env' => 'GOOGLE_PTSP_GID_CUACA_PELABUHAN',
                'form_url' => env('VITE_PTSP_LINK_CUACA_PELABUHAN'),
                'sheet_url' => env('VITE_PTSP_SHEET_TAB_CUACA_PELABUHAN'),
                'gid' => env('GOOGLE_PTSP_GID_CUACA_PELABUHAN'),
            ],
            'analisis-hujan' => [
                'label' => 'Analisis Hujan',
                'form_env' => 'VITE_PTSP_LINK_ANALISIS_HUJAN',
                'sheet_env' => 'VITE_PTSP_SHEET_TAB_ANALISIS_HUJAN',
                'gid_env' => 'GOOGLE_PTSP_GID_ANALISIS_HUJAN',
                'form_url' => env('VITE_PTSP_LINK_ANALISIS_HUJAN'),
                'sheet_url' => env('VITE_PTSP_SHEET_TAB_ANALISIS_HUJAN'),
                'gid' => env('GOOGLE_PTSP_GID_ANALISIS_HUJAN'),
            ],
            'jasa-konsultasi' => [
                'label' => 'Jasa Konsultasi',
                'form_env' => 'VITE_PTSP_LINK_JASA_KONSULTASI',
                'sheet_env' => 'VITE_PTSP_SHEET_TAB_JASA_KONSULTASI',
                'gid_env' => 'GOOGLE_PTSP_GID_JASA_KONSULTASI',
                'form_url' => env('VITE_PTSP_LINK_JASA_KONSULTASI'),
                'sheet_url' => env('VITE_PTSP_SHEET_TAB_JASA_KONSULTASI'),
                'gid' => env('GOOGLE_PTSP_GID_JASA_KONSULTASI'),
            ],
        ],
        'kritik' => [
            'label' => 'Kritik & Masukan',
            'form_url' => env('VITE_KRITIK_FORM_URL'),
            'sheet_url' => env('VITE_KRITIK_SHEET_TAB'),
            'spreadsheet_id' => env('GOOGLE_KRITIK_SHEET_ID'),
            'gid' => env('GOOGLE_KRITIK_GID'),
        ],
    ],

];
