import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { router } from "./router";
import { AuthGate } from "./features/auth/AuthGate";
import { applyPalette } from "./lib/accent";
import { getSettings } from "./lib/settings";
import { initAutoBackup } from "./data/backup";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "./index.css";

// Zastosuj wybraną paletę przed pierwszym renderem.
applyPalette(getSettings().paletteId);

// Automatyczne kopie zapasowe projektów (co 12 godzin, IndexedDB).
initAutoBackup();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AuthGate>
      <RouterProvider router={router} />
    </AuthGate>
  </React.StrictMode>
);
