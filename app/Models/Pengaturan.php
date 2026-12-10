<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Pengaturan extends Model
{
    protected $table = 'pengaturan';

    protected $primaryKey = 'id_pengaturan';

    protected $fillable = [
        'logo',
        'whatsapp',
        'instagram',
        'tarif_ongkir',
        'qris_statis',
        'pakai_midtrans',
    ];

    protected $casts = [
        'tarif_ongkir' => 'float',
        'pakai_midtrans' => 'boolean',
    ];

    public static function getQrisStatis(): ?string
    {
        try {
            return self::value('qris_statis');
        } catch (\Throwable) {
            return null;
        }
    }

    public static function getTarifOngkir(): float
    {
        try {
            return (float) (self::value('tarif_ongkir') ?? 2000.00);
        } catch (\Throwable) {
            return 2000.00;
        }
    }

    /**
     * Cek apakah pembayaran QRIS otomatis (Midtrans) sedang diaktifkan oleh admin.
     */
    public static function isMidtransAktif(): bool
    {
        try {
            $val = self::value('pakai_midtrans');

            return $val === null ? true : (bool) $val;
        } catch (\Throwable) {
            return true;
        }
    }
}
