import { createBrowserRouter, Navigate } from "react-router-dom";
import { AppShell } from "@/components/AppShell";
import { Welcome } from "@/features/projects/Welcome";
import { Dashboard } from "@/features/projects/Dashboard";
import { ProjectDetail } from "@/features/projects/ProjectDetail";
import { AuditLogView } from "@/features/audit/AuditLogView";
import { SettingsView } from "@/features/settings/SettingsView";

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: "/", element: <Welcome /> },
      { path: "/projekty", element: <Dashboard /> },
      { path: "/historia", element: <AuditLogView /> },
      { path: "/ustawienia", element: <SettingsView /> },
      { path: "/projekt/:projectId", element: <ProjectDetail /> },
      { path: "/projekt/:projectId/:tab", element: <ProjectDetail /> },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);
