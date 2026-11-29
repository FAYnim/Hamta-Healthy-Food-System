import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { createRoot } from 'react-dom/client';
import AdminLayout from './admin/layouts/admin_layout';

createInertiaApp({
    title: (title) => (title ? `${title} - Hamta Healthy Food` : 'Admin Panel - Hamta Healthy Food'),
    resolve: async (name) => {
        const page = await resolvePageComponent(
            `./pages/${name}.jsx`,
            import.meta.glob('./pages/**/*.jsx')
        );

        page.default.layout = page.default.layout || ((p) => <AdminLayout>{p}</AdminLayout>);
        return page;
    },
    setup({ el, App, props }) {
        createRoot(el).render(<App {...props} />);
    },
    progress: {
        color: '#65BD5E',
        showSpinner: false,
    },
});
