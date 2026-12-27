import { Outlet, ScrollRestoration } from 'react-router-dom';

/** Top-level layout shared by every route: renders the active route and restores scroll on navigation. */
export default function RootLayout() {
  return (
    <>
      <ScrollRestoration getKey={(location) => location.pathname} />
      <Outlet />
    </>
  );
}
