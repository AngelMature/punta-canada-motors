import { RouteObject } from 'react-router';
import HomePage from './pages/index';
import CatalogoPage from './pages/catalogo';
import ContactoPage from './pages/contacto';
import NosotrosPage from './pages/nosotros';
import AdminPage from './pages/admin';
// Eager import so renderToString doesn't hit a Suspense boundary on 404 routes
// and abort to client rendering. The prod 404 page is tiny; the dev-tools
// variant stays lazy because it pulls in dev-only code we don't want in
// production bundles.
import ProdNotFoundPage from './pages/_404';

const NotFoundPage = ProdNotFoundPage;

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/catalogo',
    element: <CatalogoPage />,
  },
  {
    path: '/contacto',
    element: <ContactoPage />,
  },
  {
    path: '/nosotros',
    element: <NosotrosPage />,
  },
  {
    path: '/admin',
    element: <AdminPage />,
  },
  {
    id: 'airo-not-found',
    path: '*',
    element: <NotFoundPage />,
  },
];

export type Path = '/' | '/catalogo' | '/contacto' | '/nosotros' | '/admin';
export type Params = Record<string, string | undefined>;
