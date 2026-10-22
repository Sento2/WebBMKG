<?php

namespace App\Exceptions;

class GoogleSheetsTabException extends GoogleSheetsException
{
    public function __construct(string $message = 'Tab Google Sheet tidak diizinkan')
    {
        parent::__construct($message, 404);
    }
}
