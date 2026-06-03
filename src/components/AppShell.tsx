import { useState } from "react";
import { Outlet } from "react-router-dom";
import { ChromeContext } from "./chrome";
import { Drawer } from "./Drawer";
import { GlobalSearch } from "@/features/search/GlobalSearch";
import { BusinessCardViewer } from "@/features/settings/BusinessCardViewer";

export function AppShell() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);

  return (
    <ChromeContext.Provider
      value={{
        openDrawer: () => setDrawerOpen(true),
        openSearch: () => setSearchOpen(true),
        openCard: () => setCardOpen(true),
      }}
    >
      <Outlet />

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenCard={() => setCardOpen(true)}
      />
      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
      <BusinessCardViewer open={cardOpen} onClose={() => setCardOpen(false)} />
    </ChromeContext.Provider>
  );
}
