import { Outlet } from 'react-router';

import { IconSprite } from 'assets/icons';

export default function SimpleLayout() {
  return (
    <>
      <IconSprite />
      <Outlet />
    </>
  );
}
