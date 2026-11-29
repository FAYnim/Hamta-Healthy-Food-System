<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Support\Header;
use Symfony\Component\HttpFoundation\Response;

class AdminAuthenticate
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->session()->has('admin_id')) {
            if ($request->header(Header::INERTIA)) {
                $request->session()->flash('error', 'Anda harus login terlebih dahulu.');

                return Inertia::location(route('admin.login'));
            }

            if ($request->expectsJson()) {
                return response()->json([
                    'ok' => false,
                    'message' => 'Sesi admin berakhir. Silakan login ulang.',
                ], 401);
            }

            return redirect()->route('admin.login')->with('error', 'Anda harus login terlebih dahulu.');
        }

        return $next($request);
    }
}
