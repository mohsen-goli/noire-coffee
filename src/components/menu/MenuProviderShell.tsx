"use client";

import { MenuProvider } from "@/components/menu/MenuContext";

export function MenuProviderShell({
  children,
}: {
  readonly children: React.ReactNode;
}) {
  return <MenuProvider>{children}</MenuProvider>;
}
