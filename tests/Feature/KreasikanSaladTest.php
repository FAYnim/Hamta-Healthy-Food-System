<?php

namespace Tests\Feature;

use App\Models\KomponenSalad;
use App\Models\Produk;
use Illuminate\Foundation\Testing\RefreshDatabase;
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
}
