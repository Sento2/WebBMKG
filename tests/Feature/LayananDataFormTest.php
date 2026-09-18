<?php

use App\Models\LayananDataBmkg;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

function validStudentRequest(): array
{
    return [
        'nama_lengkap' => 'Mahasiswa BMKG',
        'kategori_pemohon' => 'mahasiswa',
        'email_whatsapp' => '08123456789',
        'nomor_telepon' => '08123456789',
        'email' => 'mahasiswa@example.com',
        'asal_instansi_universitas' => 'Universitas Negeri',
        'nama_institusi' => 'Universitas Negeri',
        'nomor_identitas' => 'NIM-12345',
        'alamat' => 'Palu',
        'keperluan_data' => 'Penelitian tugas akhir',
        'jenis_data' => 'Data curah hujan',
        'periode' => 'Januari 2020 sampai Desember 2025',
        'lokasi_wilayah' => 'Sulawesi Tengah',
        'tanggal_pengambilan' => '2026-09-20',
        'tujuan_penggunaan' => 'Penelitian akademik non-komersial',
        'file_ktp_surat' => UploadedFile::fake()->create('ktp.pdf', 100, 'application/pdf'),
        'file_kartu_mahasiswa' => UploadedFile::fake()->image('kartu-mahasiswa.png'),
    ];
}

it('stores a student request as free', function () {
    Storage::fake('local');

    $response = $this->post('/api/layanan/kirim', validStudentRequest());

    $response->assertCreated()->assertJsonPath('status', 'success');
    expect(LayananDataBmkg::first()->gratis)->toBeTrue()
        ->and(LayananDataBmkg::first()->tarif)->toBe(0);
});

it('requires an official letter for institutional requests', function () {
    Storage::fake('local');
    $payload = validStudentRequest();
    $payload['kategori_pemohon'] = 'instansi';
    unset($payload['file_kartu_mahasiswa']);

    $this->postJson('/api/layanan/kirim', $payload)
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['file_surat_permohonan']);
});

it('stores an institutional request as free with its official letter', function () {
    Storage::fake('local');
    $payload = validStudentRequest();
    $payload['kategori_pemohon'] = 'perguruan_tinggi';
    $payload['nama_institusi'] = 'Universitas Negeri';
    unset($payload['file_kartu_mahasiswa']);
    $payload['file_surat_permohonan'] = UploadedFile::fake()->create('surat-berkop.pdf', 100, 'application/pdf');

    $this->post('/api/layanan/kirim', $payload)->assertCreated();

    expect(LayananDataBmkg::first()->gratis)->toBeTrue();
});
