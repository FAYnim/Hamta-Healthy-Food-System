<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Cabang;
use App\Models\Pengaturan;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PengaturanController extends Controller
{
    public function index(): Response
    {
        $pengaturan = Pengaturan::firstOrCreate([], [
            'whatsapp' => '+6285812345678',
            'instagram' => '@hamta.sby',
        ]);

        $cabang = Cabang::orderBy('nama_cabang')
            ->get()
            ->map(fn (Cabang $item): array => [
                'id_cabang' => $item->id_cabang,
                'nama_cabang' => $item->nama_cabang,
                'alamat' => $item->alamat,
                'jam_buka' => substr((string) $item->jam_buka, 0, 5),
                'jam_tutup' => substr((string) $item->jam_tutup, 0, 5),
                'jam_buka_weekend' => $item->jam_buka_weekend ? substr((string) $item->jam_buka_weekend, 0, 5) : '',
                'jam_tutup_weekend' => $item->jam_tutup_weekend ? substr((string) $item->jam_tutup_weekend, 0, 5) : '',
                'layani_pickup' => (bool) $item->layani_pickup,
                'layani_dinein' => (bool) $item->layani_dinein,
            ])
            ->values();

        return Inertia::render('admin/pengaturan', [
            'pengaturan' => [
                'logo_url' => $pengaturan->logo ? Storage::url($pengaturan->logo) : null,
                'qris_statis_url' => $pengaturan->qris_statis ? Storage::url($pengaturan->qris_statis) : null,
                'pakai_midtrans' => (bool) ($pengaturan->pakai_midtrans ?? true),
                'whatsapp' => $pengaturan->whatsapp ?? '',
                'instagram' => $pengaturan->instagram ?? '',
                'tarif_ongkir' => (float) ($pengaturan->tarif_ongkir ?? 2000),
            ],
            'cabang' => $cabang,
        ]);
    }

    public function updateIdentitas(Request $request): RedirectResponse
    {
        $request->validate([
            'logo' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'],
            'hapus_logo' => ['nullable', 'boolean'],
        ]);

        $pengaturan = Pengaturan::firstOrCreate([], [
            'whatsapp' => '+6285812345678',
            'instagram' => '@hamta.sby',
        ]);
        $logoLama = $pengaturan->logo;
        $logo = $logoLama;

        if ($request->hasFile('logo')) {
            $logo = $request->file('logo')->store('pengaturan', 'public');
        } elseif ($request->boolean('hapus_logo')) {
            $logo = null;
        }

        $pengaturan->update(['logo' => $logo]);

        if ($logoLama && $logo !== $logoLama) {
            Storage::disk('public')->delete($logoLama);
        }

        return redirect()->route('admin.pengaturan')
            ->with('success', 'Logo usaha berhasil diperbarui.');
    }

    public function updateQrisStatis(Request $request): RedirectResponse
    {
        $request->validate([
            'qris_statis' => ['nullable', 'image', 'mimes:png,jpg,jpeg,webp', 'max:2048'],
            'hapus_qris' => ['nullable', 'boolean'],
        ], [
            'qris_statis.image' => 'File QRIS harus berupa gambar.',
            'qris_statis.mimes' => 'Format file QRIS harus PNG, JPG, JPEG, atau WebP.',
            'qris_statis.max' => 'Ukuran file QRIS maksimal 2 MB.',
        ]);

        $pengaturan = Pengaturan::firstOrCreate([], [
            'whatsapp' => '+6285812345678',
            'instagram' => '@hamta.sby',
        ]);
        $qrisLama = $pengaturan->qris_statis;
        $qris = $qrisLama;

        if ($request->hasFile('qris_statis')) {
            $qris = $request->file('qris_statis')->store('pengaturan', 'public');
        } elseif ($request->boolean('hapus_qris')) {
            $qris = null;
        }

        $updateData = ['qris_statis' => $qris];
        if ($qris === null && $request->boolean('hapus_qris')) {
            $updateData['pakai_midtrans'] = true;
        }

        $pengaturan->update($updateData);

        if ($qrisLama && $qris !== $qrisLama) {
            Storage::disk('public')->delete($qrisLama);
        }

        $pesan = $qris === null && $request->boolean('hapus_qris')
            ? 'QRIS statis berhasil dihapus.'
            : 'QRIS statis berhasil diperbarui.';

        return redirect()->route('admin.pengaturan')
            ->with('success', $pesan);
    }

    public function updateModePembayaran(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'pakai_midtrans' => ['required', 'boolean'],
        ]);

        $pengaturan = Pengaturan::firstOrCreate([], [
            'whatsapp' => '+6285812345678',
            'instagram' => '@hamta.sby',
        ]);

        $pakaiMidtrans = (bool) $data['pakai_midtrans'];

        if (! $pakaiMidtrans && empty($pengaturan->qris_statis)) {
            throw ValidationException::withMessages([
                'pakai_midtrans' => 'Unggah gambar QRIS statis terlebih dahulu sebelum mengaktifkan mode QRIS Statis saja.',
            ]);
        }

        $pengaturan->update(['pakai_midtrans' => $pakaiMidtrans]);

        $pesan = $pakaiMidtrans
            ? 'Mode pembayaran diubah ke Payment Gateway Otomatis (Midtrans).'
            : 'Mode pembayaran diubah ke QRIS Statis Saja (verifikasi manual).';

        return redirect()->route('admin.pengaturan')
            ->with('success', $pesan);
    }

    public function updateKontak(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'whatsapp' => ['nullable', 'string', 'max:20'],
            'instagram' => ['nullable', 'string', 'max:50'],
        ]);

        Pengaturan::firstOrCreate([], [
            'whatsapp' => '+6285812345678',
            'instagram' => '@hamta.sby',
        ])->update([
            'whatsapp' => $data['whatsapp'] ?? null,
            'instagram' => $data['instagram'] ?? null,
        ]);

        return redirect()->route('admin.pengaturan')
            ->with('success', 'Kontak dan media sosial berhasil diperbarui.');
    }

    public function updatePengiriman(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'tarif_ongkir' => ['required', 'numeric', 'min:0'],
        ], [
            'tarif_ongkir.required' => 'Tarif ongkos kirim wajib diisi.',
            'tarif_ongkir.numeric' => 'Tarif ongkos kirim harus berupa angka.',
            'tarif_ongkir.min' => 'Tarif ongkos kirim minimal Rp 0.',
        ]);

        Pengaturan::firstOrCreate([], [
            'whatsapp' => '+6285812345678',
            'instagram' => '@hamta.sby',
            'tarif_ongkir' => 2000,
        ])->update([
            'tarif_ongkir' => $data['tarif_ongkir'],
        ]);

        return redirect()->route('admin.pengaturan')
            ->with('success', 'Tarif ongkos kirim berhasil diperbarui.');
    }

    public function storeCabang(Request $request): RedirectResponse
    {
        $data = $request->validate($this->rulesCabang());

        if (! $request->boolean('layani_pickup') && ! $request->boolean('layani_dinein')) {
            return back()->withInput()->withErrors([
                'layanan' => 'Pilih minimal satu layanan: pickup atau dine-in.',
            ]);
        }

        Cabang::create($this->atributCabang($data, $request));

        return redirect()->route('admin.pengaturan')
            ->with('success', 'Cabang "'.$data['nama_cabang'].'" berhasil ditambahkan.');
    }

    public function updateCabang(Request $request, Cabang $cabang): RedirectResponse
    {
        $data = $request->validate($this->rulesCabang());

        if (! $request->boolean('layani_pickup') && ! $request->boolean('layani_dinein')) {
            return back()->withInput()->withErrors([
                'layanan' => 'Pilih minimal satu layanan: pickup atau dine-in.',
            ]);
        }

        $cabang->update($this->atributCabang($data, $request));

        return redirect()->route('admin.pengaturan')
            ->with('success', 'Cabang "'.$data['nama_cabang'].'" berhasil diperbarui.');
    }

    public function destroyCabang(Cabang $cabang): RedirectResponse
    {
        if ($cabang->pesanan()->exists() || $cabang->produk()->exists()) {
            return redirect()->route('admin.pengaturan')
                ->with('error', 'Cabang "'.$cabang->nama_cabang.'" tidak bisa dihapus karena masih dipakai pesanan atau produk.');
        }

        $namaCabang = $cabang->nama_cabang;
        $cabang->delete();

        return redirect()->route('admin.pengaturan')
            ->with('success', 'Cabang "'.$namaCabang.'" berhasil dihapus.');
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    private function atributCabang(array $data, Request $request): array
    {
        return [
            'nama_cabang' => $data['nama_cabang'],
            'alamat' => $data['alamat'],
            'jam_buka' => $data['jam_buka'],
            'jam_tutup' => $data['jam_tutup'],
            'jam_buka_weekend' => $data['jam_buka_weekend'] ?? null,
            'jam_tutup_weekend' => $data['jam_tutup_weekend'] ?? null,
            'layani_pickup' => $request->boolean('layani_pickup'),
            'layani_dinein' => $request->boolean('layani_dinein'),
        ];
    }

    /** @return array<string, array<int, string>> */
    private function rulesCabang(): array
    {
        return [
            'nama_cabang' => ['required', 'string', 'max:100'],
            'alamat' => ['required', 'string', 'max:255'],
            'jam_buka' => ['required', 'date_format:H:i'],
            'jam_tutup' => ['required', 'date_format:H:i'],
            'jam_buka_weekend' => ['nullable', 'date_format:H:i', 'required_with:jam_tutup_weekend'],
            'jam_tutup_weekend' => ['nullable', 'date_format:H:i', 'required_with:jam_buka_weekend'],
            'layani_pickup' => ['nullable', 'boolean'],
            'layani_dinein' => ['nullable', 'boolean'],
        ];
    }
}
