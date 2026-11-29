<?php

namespace Tests\Feature;

use App\Models\Cabang;
use App\Models\Pesanan;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class AdminInertiaSpaTest extends TestCase
{
    use RefreshDatabase;

    private function adminSession(): array
    {
        return ['admin_id' => 1, 'admin_nama' => 'Kasir Test'];
    }

    public function test_semua_tujuh_modul_admin_merender_komponen_inertia(): void
    {
        $routes = [
            ['admin.dashboard', 'admin/dashboard'],
            ['admin.kasir', 'admin/kasir'],
            ['admin.daftar_pesanan', 'admin/daftar_pesanan'],
            ['admin.kelola_menu', 'admin/kelola_menu'],
            ['admin.promo.index', 'admin/promo'],
            ['admin.laporan', 'admin/laporan'],
            ['admin.pengaturan', 'admin/pengaturan'],
        ];

        foreach ($routes as [$routeName, $component]) {
            $this->withSession($this->adminSession())
                ->get(route($routeName))
                ->assertOk()
                ->assertInertia(fn (Assert $page) => $page
                    ->component($component)
                    ->where('auth.admin.nama', 'Kasir Test')
                    ->has('order_badges')
                );
        }
    }

    public function test_session_habis_saat_inertia_request_mengembalikan_location_login(): void
    {
        $this->withHeader('X-Inertia', 'true')
            ->get(route('admin.dashboard'))
            ->assertStatus(409)
            ->assertHeader('X-Inertia-Location', route('admin.login'));
    }

    public function test_session_habis_saat_json_polling_mengembalikan_401(): void
    {
        $this->getJson(route('admin.notifications.summary'))
            ->assertStatus(401)
            ->assertJsonPath('ok', false);
    }

    public function test_logout_inertia_mengembalikan_location_login(): void
    {
        $this->withSession($this->adminSession())
            ->withHeader('X-Inertia', 'true')
            ->post(route('admin.logout'))
            ->assertStatus(409)
            ->assertHeader('X-Inertia-Location', route('admin.login'));
    }

    public function test_notifications_summary_mengembalikan_jumlah_pesanan_aktif(): void
    {
        $cabang = Cabang::create([
            'nama_cabang' => 'Hamta MERR',
            'alamat' => 'Surabaya',
            'jam_buka' => '09:00:00',
            'jam_tutup' => '21:00:00',
            'layani_pickup' => true,
        ]);

        Pesanan::create([
            'kode_pesanan' => 'HMT-NOTIF-01',
            'jenis' => 'online',
            'nama_pelanggan' => 'Budi',
            'metode_ambil' => 'pickup',
            'id_cabang' => $cabang->id_cabang,
            'subtotal' => 25000,
            'total_bayar' => 25000,
            'metode_bayar' => 'qris_statis',
            'status_pembayaran' => 'menunggu_verifikasi',
            'status_pesanan' => 'diproses',
        ]);

        $this->withSession($this->adminSession())
            ->getJson(route('admin.notifications.summary'))
            ->assertOk()
            ->assertJsonPath('ok', true)
            ->assertJsonPath('diproses', 1)
            ->assertJsonPath('menunggu_verifikasi', 1);
    }
}
