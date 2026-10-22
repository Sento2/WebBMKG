<?php

namespace App\Exceptions;

class GoogleSheetsWriteAccessException extends GoogleSheetsException
{
    public function __construct(string $message = 'Akses tulis belum diberikan pada Google Sheet')
    {
        parent::__construct($message, 403);
    }
}
