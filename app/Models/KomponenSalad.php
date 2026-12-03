<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class KomponenSalad extends Model
{
    protected $table = 'komponen_salad';

    protected $primaryKey = 'id_komponen';

    protected $fillable = [
        'nama_komponen',
        'jenis',
        'harga_tambahan',
        'foto',
        'deskripsi',
        'status_aktif',
    ];

    /**
     * Cek apakah komponen punya aset PNG transparan bawaan di public/images/kreasi.
     */
    public function defaultKreasiAssetPath(): ?string
    {
        $relativePath = 'images/kreasi/'.Str::slug($this->nama_komponen).'.png';

        return file_exists(public_path($relativePath)) ? $relativePath : null;
    }

    /**
     * Resolve URL gambar komponen: prioritaskan upload custom admin, lalu aset PNG bawaan.
     */
    public function resolveFotoUrl(): ?string
    {
        if ($this->foto) {
            return asset('storage/'.$this->foto);
        }

        $defaultAsset = $this->defaultKreasiAssetPath();

        return $defaultAsset ? asset($defaultAsset) : null;
    }

    // Satu komponen salad bisa terdiri dari banyak bahan (lewat junction komponen_bahan)
    public function bahan()
    {
        return $this->belongsToMany(
            Bahan::class,
            'komponen_bahan',
            'id_komponen',
            'id_bahan'
        );
    }

    // Satu komponen salad bisa dipilih di banyak detail pesanan custom (lewat junction detail_pesanan_komponen)
    public function detailPesanan()
    {
        return $this->belongsToMany(
            DetailPesanan::class,
            'detail_pesanan_komponen',
            'id_komponen',
            'id_detail'
        )->withPivot('harga_tambahan');
    }
}
