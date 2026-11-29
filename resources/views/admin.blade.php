<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title inertia>Admin Panel - Hamta Healthy Food</title>
    @include('partials.favicon')

    @if (file_exists(public_path('build/manifest.json')) || file_exists(public_path('hot')))
        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/admin.jsx'])
    @endif
    @inertiaHead
</head>
<body class="bg-hamta-cream text-hamta-black antialiased min-h-screen">
    @inertia
</body>
</html>
