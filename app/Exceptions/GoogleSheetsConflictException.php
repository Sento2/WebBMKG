<?php

namespace App\Exceptions;

class GoogleSheetsConflictException extends GoogleSheetsException
{
    public function __construct(string $message = 'Data berubah, muat ulang')
    {
        parent::__construct($message, 409);
    }
}
