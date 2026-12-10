<?php

namespace Tests\Feature;

use App\Models\Admin;
use App\Models\Cabang;
use App\Models\Pengaturan;
use App\Models\Pesanan;
use App\Models\Produk;
use App\Services\MidtransService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Mockery;
use Tests\TestCase;

class KasirQrisPopupTest extends TestCase
{
    use RefreshDatabase;

    protected Admin $admin;

    protected Cabang $cabangMerr;

    protected Produk $produk;

    protected function setUp(): void
    {
        parent::setUp();

        $this->cabangMerr = Cabang::create([
            'nama_cabang' => 'Hamta MERR',
            'alamat' => 'Apartemen Bale Hinggil',
            'jam_buka' => '09:00',
            'jam_tutup' => '21:00',
            'layani_pickup' => true,
            'layani_dinein' => false,
        ]);

        $this->admin = Admin::create([
            'nama' => 'Kasir MERR',
            'username' => 'kasirmerr',
            'password' => Hash::make('password123'),
        ]);

        $this->produk = Produk::create([
            'nama_produk' => 'Salad Sayur',
            'kategori' => 'Salad',
            'harga_online' => 25000,
            'harga_offline' => 20000,
            'bisa_dikustom' => false,
            'status_aktif' => true,
        ]);
    }

    private function adminSession(): array
    {
        return [
            'admin_id' => $this->admin->id_admin,
            'admin_nama' => $this->admin->nama,
        ];
    }

    public function test_kasir_ajax_qris_menghasilkan_qr_midtrans_dan_status_pending(): void
    {
        $mockMidtrans = Mockery::mock(MidtransService::class);
        $mockMidtrans->shouldReceive('chargeQris')
            ->once()
            ->andReturn([
                'status_code' => '201',
                'qr_url' => 'https://api.sandbox.midtrans.com/v2/qris/test-qr.png',
                'expiry_time' => now()->addMinutes(15)->format('Y-m-d H:i:s'),
            ]);
        $this->app->instance(MidtransService::class, $mockMidtrans);

        $response = $this->withSession($this->adminSession())
            ->postJson(route('admin.kasir.store'), [
                'id_cabang' => $this->cabangMerr->id_cabang,
                'nama_pelanggan' => 'Budi',
                'metode_bayar' => 'qris',
                'cart' => [
                    [
                        'tipe' => 'produk',
                        'id_produk' => $this->produk->id_produk,
                        'jumlah' => 2,
                    ],
                ],
            ]);

        $response->assertOk()
            ->assertJson([
                'ok' => true,
                'mode' => 'midtrans',
                'total_bayar' => 40000.0,
                'qr_url' => 'https://api.sandbox.midtrans.com/v2/qris/test-qr.png',
                'status_pembayaran' => 'pending',
            ]);

        $kode = $response->json('kode_pesanan');

        $this->assertDatabaseHas('pesanan', [
            'kode_pesanan' => $kode,
            'jenis' => 'kasir',
            'metode_bayar' => 'midtrans',
            'status_pembayaran' => 'pending',
            'total_bayar' => 40000,
        ]);
    }

    public function test_kasir_ajax_qris_fallback_ke_qris_statis_saat_midtrans_gagal(): void
    {
        Pengaturan::create([
            'qris_statis' => 'qris/toko-statis.png',
            'tarif_ongkir' => 2000,
        ]);

        $mockMidtrans = Mockery::mock(MidtransService::class);
        $mockMidtrans->shouldReceive('chargeQris')
            ->once()
            ->andThrow(new \Exception('Midtrans timeout'));
        $this->app->instance(MidtransService::class, $mockMidtrans);

        $response = $this->withSession($this->adminSession())
            ->postJson(route('admin.kasir.store'), [
                'id_cabang' => $this->cabangMerr->id_cabang,
                'metode_bayar' => 'qris',
                'cart' => [
                    [
                        'tipe' => 'produk',
                        'id_produk' => $this->produk->id_produk,
                        'jumlah' => 1,
                    ],
                ],
            ]);

        $response->assertOk()
            ->assertJson([
                'ok' => true,
                'mode' => 'qris_statis',
                'total_bayar' => 20000.0,
                'status_pembayaran' => 'menunggu_verifikasi',
            ]);

        $this->assertStringContainsString('qris/toko-statis.png', (string) $response->json('qris_statis_img'));
    }

    public function test_kasir_polling_konfirmasi_manual_dan_regenerate_qris(): void
    {
        $pesanan = Pesanan::create([
            'kode_pesanan' => 'HMT-261129-ABCDE',
            'jenis' => 'kasir',
            'metode_ambil' => 'pickup',
            'id_cabang' => $this->cabangMerr->id_cabang,
            'ongkir' => 0,
            'status_ongkir' => 'tidak_perlu',
            'subtotal' => 20000,
            'total_diskon' => 0,
            'total_bayar' => 20000,
            'metode_bayar' => 'midtrans',
            'midtrans_order_id' => 'HMT-261129-ABCDE-1',
            'midtrans_response' => [
                'qr_url' => 'https://api.sandbox.midtrans.com/v2/qris/old.png',
                'expiry_time' => now()->subMinute()->format('Y-m-d H:i:s'),
            ],
            'status_pembayaran' => 'pending',
            'status_pesanan' => 'diproses',
            'id_admin' => $this->admin->id_admin,
        ]);

        // Polling mendeteksi expired
        $statusRes = $this->withSession($this->adminSession())
            ->getJson(route('admin.kasir.status', $pesanan->kode_pesanan));

        $statusRes->assertOk()
            ->assertJson([
                'ok' => true,
                'is_expired' => true,
                'status_pembayaran' => 'expired',
            ]);

        // Regenerate QRIS
        $mockMidtrans = Mockery::mock(MidtransService::class);
        $mockMidtrans->shouldReceive('chargeQris')
            ->once()
            ->andReturn([
                'status_code' => '201',
                'qr_url' => 'https://api.sandbox.midtrans.com/v2/qris/new.png',
                'expiry_time' => now()->addMinutes(15)->format('Y-m-d H:i:s'),
            ]);
        $this->app->instance(MidtransService::class, $mockMidtrans);

        $regenRes = $this->withSession($this->adminSession())
            ->postJson(route('admin.kasir.regenerate_qris', $pesanan->kode_pesanan));

        $regenRes->assertOk()
            ->assertJson([
                'ok' => true,
                'mode' => 'midtrans',
                'qr_url' => 'https://api.sandbox.midtrans.com/v2/qris/new.png',
                'status_pembayaran' => 'pending',
            ]);

        // Konfirmasi manual
        $confirmRes = $this->withSession($this->adminSession())
            ->postJson(route('admin.kasir.konfirmasi', $pesanan->kode_pesanan));

        $confirmRes->assertOk()
            ->assertJson([
                'ok' => true,
                'status_pembayaran' => 'terverifikasi',
            ]);

        // Batal ditolak karena sudah lunas
        $batalRes = $this->withSession($this->adminSession())
            ->postJson(route('admin.kasir.batal', $pesanan->kode_pesanan));

        $batalRes->assertStatus(422)
            ->assertJson(['ok' => false]);
    }

    public function test_kasir_batal_pesanan_pending(): void
    {
        $pesanan = Pesanan::create([
            'kode_pesanan' => 'HMT-261129-BATAL',
            'jenis' => 'kasir',
            'metode_ambil' => 'pickup',
            'id_cabang' => $this->cabangMerr->id_cabang,
            'ongkir' => 0,
            'status_ongkir' => 'tidak_perlu',
            'subtotal' => 20000,
            'total_diskon' => 0,
            'total_bayar' => 20000,
            'metode_bayar' => 'midtrans',
            'status_pembayaran' => 'pending',
            'status_pesanan' => 'diproses',
            'id_admin' => $this->admin->id_admin,
        ]);

        $res = $this->withSession($this->adminSession())
            ->postJson(route('admin.kasir.batal', $pesanan->kode_pesanan));

        $res->assertOk()
            ->assertJson([
                'ok' => true,
                'status_pembayaran' => 'ditolak',
                'status_pesanan' => 'batal',
            ]);
    }

    public function test_kasir_langsung_pakai_qris_statis_tanpa_memanggil_midtrans_saat_toggle_nonaktif(): void
    {
        Pengaturan::create([
            'qris_statis' => 'qris/toko-statis.png',
            'tarif_ongkir' => 2000,
            'pakai_midtrans' => false,
        ]);

        $mockMidtrans = Mockery::mock(MidtransService::class);
        $mockMidtrans->shouldNotReceive('chargeQris');
        $this->app->instance(MidtransService::class, $mockMidtrans);

        $response = $this->withSession($this->adminSession())
            ->postJson(route('admin.kasir.store'), [
                'id_cabang' => $this->cabangMerr->id_cabang,
                'nama_pelanggan' => 'Rina Statis',
                'metode_bayar' => 'qris',
                'cart' => [
                    [
                        'tipe' => 'produk',
                        'id_produk' => $this->produk->id_produk,
                        'jumlah' => 1,
                    ],
                ],
            ]);

        $response->assertOk()
            ->assertJson([
                'ok' => true,
                'mode' => 'qris_statis',
                'status_pembayaran' => 'menunggu_verifikasi',
            ]);

        $this->assertDatabaseHas('pesanan', [
            'kode_pesanan' => $response->json('kode_pesanan'),
            'metode_bayar' => 'qris_statis',
            'status_pembayaran' => 'menunggu_verifikasi',
        ]);
    }
}
