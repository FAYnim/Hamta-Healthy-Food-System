<?php

namespace Tests\Feature;

use App\Models\KomponenSalad;
use App\Models\Produk;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class KreasikanSaladTest extends TestCase
{
    use RefreshDatabase;

    public function test_kreasikan_salad_displays_active_bases_and_components(): void
    {
        Produk::create([
            'nama_produk' => 'Regular Bowl',
            'kategori' => 'Salad',
            'harga_online' => 25000,
            'harga_offline' => 25000,
            'bisa_dikustom' => true,
            'status_aktif' => true,
        ]);

        Produk::create([
            'nama_produk' => 'Non Custom Salad',
            'kategori' => 'Salad',
            'harga_online' => 30000,
            'harga_offline' => 30000,
            'bisa_dikustom' => false,
            'status_aktif' => true,
        ]);

        KomponenSalad::create([
            'nama_komponen' => 'Selada',
            'jenis' => 'sayuran',
            'harga_tambahan' => 0,
            'status_aktif' => true,
        ]);

        KomponenSalad::create([
            'nama_komponen' => 'Grilled Chicken',
            'jenis' => 'protein',
            'harga_tambahan' => 8000,
            'status_aktif' => true,
        ]);

        KomponenSalad::create([
            'nama_komponen' => 'Bahan Nonaktif',
            'jenis' => 'sayuran',
            'harga_tambahan' => 0,
            'status_aktif' => false,
        ]);

        $response = $this->get(route('customer.kreasikan_salad'));

        $response->assertOk();
        $response->assertSee('Regular Bowl');
        $response->assertDontSee('Non Custom Salad');
        $response->assertSee('Selada');
        $response->assertSee('Grilled Chicken');
        $response->assertDontSee('Bahan Nonaktif');
        $response->assertSee('kreasi-bowl-stage');
    }

    public function test_custom_foto_overrides_default_kreasi_asset_on_public_and_admin(): void
    {
        Produk::create([
            'nama_produk' => 'Large Bowl',
            'kategori' => 'Salad',
            'harga_online' => 30000,
            'harga_offline' => 30000,
            'bisa_dikustom' => true,
            'status_aktif' => true,
        ]);

        KomponenSalad::create([
            'nama_komponen' => 'Selada',
            'jenis' => 'sayuran',
            'harga_tambahan' => 0,
            'foto' => null,
            'status_aktif' => true,
        ]);

        KomponenSalad::create([
            'nama_komponen' => 'Tomat',
            'jenis' => 'sayuran',
            'harga_tambahan' => 1000,
            'foto' => 'komponen/tomat-custom.png',
            'status_aktif' => true,
        ]);

        $publicResponse = $this->get(route('customer.kreasikan_salad'));
        $publicResponse->assertOk();
        $publicResponse->assertSee('images/kreasi/selada.png');
        $publicResponse->assertSee('storage/komponen/tomat-custom.png');
        $publicResponse->assertDontSee('images/kreasi/tomat.png');

        $this->withSession(['admin_id' => 1, 'admin_nama' => 'Uji'])
            ->get(route('admin.kelola_menu', ['tab' => 'komponen']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/kelola_menu')
                ->has('salad_dasar', 1)
                ->where('salad_dasar.0.nama_produk', 'Large Bowl')
                ->has('komponen', 2)
                ->where('komponen.0.nama_komponen', 'Selada')
                ->where('komponen.0.foto_sumber', 'default')
                ->where('komponen.1.nama_komponen', 'Tomat')
                ->where('komponen.1.foto_sumber', 'custom')
            );
    }
}
