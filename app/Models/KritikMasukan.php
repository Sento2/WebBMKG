<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class KritikMasukan extends Model
{
    protected $fillable = ['nama_lengkap', 'email', 'jenis', 'pesan', 'status'];
}
