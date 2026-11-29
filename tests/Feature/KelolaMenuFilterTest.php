<?php

namespace Tests\Feature;

use App\Models\Produk;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class KelolaMenuFilterTest extends TestCase
{
    use RefreshDatabase;

    private function admin()
    {
        return $this->withSession(['admin_id' => 1, 'admin_nama' => 'Uji']);
    }

    private function produk(string $nama, string $kategori = 'Salad'): Produk
    {
        return Produk::create([
            'nama_produk' => $nama,
            'kategori' => $kategori,
            'harga_offline' => 15000,
            'harga_online' => 18000,
            'status_aktif' => true,
        ]);
    }

    public function test_filter_kategori_hanya_menampilkan_kategori_itu(): void
    {
        $this->produk('Salad Uji', 'Salad');
        $this->produk('Sandwich Ayam', 'Sandwich');

        $this->admin()
            ->get(route('admin.kelola_menu', ['kategori' => 'Salad']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/kelola_menu')
                ->where('kategori', 'Salad')
                ->has('produk.data', 1)
                ->where('produk.data.0.nama_produk', 'Salad Uji')
            );
    }

    public function test_pencarian_bersifat_substring(): void
    {
        $this->produk('Salad Uji', 'Salad');
        $this->produk('Sandwich Ayam', 'Sandwich');

        $this->admin()
            ->get(route('admin.kelola_menu', ['cari' => 'ayam']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/kelola_menu')
                ->where('cari', 'ayam')
                ->has('produk.data', 1)
                ->where('produk.data.0.nama_produk', 'Sandwich Ayam')
            );
    }

    public function test_filter_dan_pencarian_digabung(): void
    {
        $this->produk('Juice Ayam', 'Juice');
        $this->produk('Juice Jeruk', 'Juice');
        $this->produk('Sandwich Ayam', 'Sandwich');

        $this->admin()
            ->get(route('admin.kelola_menu', ['kategori' => 'Juice', 'cari' => 'ayam']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/kelola_menu')
                ->where('kategori', 'Juice')
                ->where('cari', 'ayam')
                ->has('produk.data', 1)
                ->where('produk.data.0.nama_produk', 'Juice Ayam')
            );
    }

    public function test_pencarian_karakter_nol_tetap_menyaring(): void
    {
        $this->produk('Menu 0', 'Salad');
        $this->produk('Menu 1', 'Salad');

        $this->admin()
            ->get(route('admin.kelola_menu', ['cari' => '0']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/kelola_menu')
                ->where('cari', '0')
                ->has('produk.data', 1)
                ->where('produk.data.0.nama_produk', 'Menu 0')
            );
    }

    public function test_kategori_tidak_valid_diabaikan(): void
    {
        $this->produk('Salad Uji', 'Salad');

        $this->admin()
            ->get(route('admin.kelola_menu', ['kategori' => 'Soup']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/kelola_menu')
                ->where('kategori', null)
                ->has('produk.data', 1)
                ->where('produk.data.0.nama_produk', 'Salad Uji')
            );
    }

    public function test_cari_berupa_array_tidak_error(): void
    {
        $this->produk('Salad Uji', 'Salad');

        $this->admin()
            ->get(route('admin.kelola_menu', ['cari' => ['x']]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/kelola_menu')
                ->where('cari', null)
                ->has('produk.data', 1)
                ->where('produk.data.0.nama_produk', 'Salad Uji')
            );
    }

    public function test_dibatasi_sepuluh_baris_per_halaman(): void
    {
        for ($i = 1; $i <= 12; $i++) {
            $this->produk(sprintf('Menu %02d', $i), 'Salad');
        }

        $this->admin()
            ->get(route('admin.kelola_menu'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/kelola_menu')
                ->has('produk.data', 10)
                ->where('produk.total', 12)
            );
    }

    public function test_halaman_kedua_membawa_query_string_filter(): void
    {
        for ($i = 1; $i <= 12; $i++) {
            $this->produk(sprintf('Menu %02d', $i), 'Salad');
        }

        $this->admin()
            ->get(route('admin.kelola_menu', ['kategori' => 'Salad', 'cari' => 'Menu']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/kelola_menu')
                ->where('produk.next_page_url', fn ($url) => str_contains($url, 'kategori=Salad') && str_contains($url, 'cari=Menu'))
            );
    }

    public function test_empty_state_filter_mengirim_status_filter_aktif(): void
    {
        $this->produk('Salad Uji', 'Salad');

        $this->admin()
            ->get(route('admin.kelola_menu', ['cari' => 'tidakada']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/kelola_menu')
                ->where('cari', 'tidakada')
                ->has('produk.data', 0)
                ->where('produk.total', 0)
            );
    }

    public function test_empty_state_pencarian_nol_tetap_membawa_cari_nol(): void
    {
        $this->produk('Menu 1', 'Salad');

        $this->admin()
            ->get(route('admin.kelola_menu', ['cari' => '0']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/kelola_menu')
                ->where('cari', '0')
                ->has('produk.data', 0)
                ->where('produk.total', 0)
            );
    }

    public function test_empty_state_tanpa_filter_mengirim_total_nol(): void
    {
        $this->admin()
            ->get(route('admin.kelola_menu'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/kelola_menu')
                ->where('kategori', null)
                ->where('cari', null)
                ->has('produk.data', 0)
                ->where('produk.total', 0)
            );
    }

    public function test_halaman_di_luar_jangkauan_tetap_mempertahankan_total_asli(): void
    {
        for ($i = 1; $i <= 12; $i++) {
            $this->produk(sprintf('Menu %02d', $i), 'Salad');
        }

        $this->admin()
            ->get(route('admin.kelola_menu', ['page' => 5]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/kelola_menu')
                ->has('produk.data', 0)
                ->where('produk.total', 12)
            );
    }

    public function test_halaman_di_luar_jangkauan_dengan_filter_tetap_mempertahankan_total_asli(): void
    {
        for ($i = 1; $i <= 12; $i++) {
            $this->produk(sprintf('Menu %02d', $i), 'Salad');
        }

        $this->admin()
            ->get(route('admin.kelola_menu', ['kategori' => 'Salad', 'cari' => 'Menu', 'page' => 5]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/kelola_menu')
                ->where('kategori', 'Salad')
                ->where('cari', 'Menu')
                ->has('produk.data', 0)
                ->where('produk.total', 12)
            );
    }
}
