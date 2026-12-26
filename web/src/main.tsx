import '@fontsource-variable/anek-latin/wght.css';
import '@fontsource-variable/anek-devanagari/wght.css';
import '@fontsource-variable/anek-tamil/wght.css';
import './styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { LanguageProvider } from './i18n';
import { Shell } from './shell';
import './theme';

const router = createBrowserRouter([
  {
    element: <Shell />,
    HydrateFallback: () => null,
    children: [
      { path: '/', lazy: () => import('./screens/credentials') },
      { path: '/credentials/:id', lazy: () => import('./screens/credential-detail') },
      { path: '/add', lazy: () => import('./screens/add') },
      { path: '/offer', lazy: () => import('./screens/offer') },
      { path: '/request', lazy: () => import('./screens/request') },
      { path: '/activity', lazy: () => import('./screens/activity') },
      { path: '/settings', lazy: () => import('./screens/settings') },
      { path: '*', lazy: () => import('./screens/credentials') }
    ]
  }
]);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LanguageProvider>
      <RouterProvider router={router} />
    </LanguageProvider>
  </StrictMode>
);
