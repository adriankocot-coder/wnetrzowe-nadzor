import { createContext, useContext } from "react";

// Globalne akcje powłoki aplikacji (drawer, wyszukiwarka, wizytówka),
// dostępne z dowolnego ekranu przez useChrome().
export interface ChromeActions {
  openDrawer: () => void;
  openSearch: () => void;
  openCard: () => void;
}

export const ChromeContext = createContext<ChromeActions>({
  openDrawer: () => {},
  openSearch: () => {},
  openCard: () => {},
});

export function useChrome(): ChromeActions {
  return useContext(ChromeContext);
}
