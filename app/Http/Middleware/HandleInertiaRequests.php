<?php

namespace App\Http\Middleware;

use App\Models\Pengaturan;
use App\Models\Pesanan;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @var string
     */
    protected $rootView = 'admin';

    /**
     * Determines the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default across admin Inertia pages.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $logo = Schema::hasTable('pengaturan')
            ? Pengaturan::query()->value('logo')
            : null;

        $orderBadges = Schema::hasTable('pesanan')
            ? [
                'diproses' => Pesanan::where('status_pesanan', 'diproses')->count(),
                'menunggu_verifikasi' => Pesanan::where('status_pembayaran', 'menunggu_verifikasi')->count(),
            ]
            : ['diproses' => 0, 'menunggu_verifikasi' => 0];

        return [
            ...parent::share($request),
            'auth' => [
                'admin' => $request->session()->has('admin_id')
                    ? [
                        'id' => $request->session()->get('admin_id'),
                        'nama' => $request->session()->get('admin_nama', 'Admin'),
                    ]
                    : null,
            ],
            'store' => [
                'logo_url' => $logo ? Storage::url($logo) : null,
            ],
            'order_badges' => $orderBadges,
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'last_kasir_order' => fn () => $request->session()->get('last_kasir_order'),
            ],
        ];
    }
}
