import { useEffect, useRef, useState } from "react";
import { isSupabaseConfigured, supabase } from "@/data/supabase/client";
import { activateCloud, deactivateCloud } from "@/data/storage";
import { LoginScreen } from "./LoginScreen";

type State = "loading" | "no-session" | "ready";

// Gdy Supabase nie jest skonfigurowane → tryb lokalny (bez logowania).
export function AuthGate({ children }: { children: React.ReactNode }) {
  if (!isSupabaseConfigured || !supabase) return <>{children}</>;
  return <SupabaseGate>{children}</SupabaseGate>;
}

function SupabaseGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>("loading");
  const activatedFor = useRef<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function handle(session: { user?: { id: string } } | null) {
      const userId = session?.user?.id ?? null;
      if (userId) {
        // Pobierz dane z chmury tylko raz na sesję (nie przy każdym odświeżeniu tokenu).
        if (activatedFor.current !== userId) {
          activatedFor.current = userId;
          await activateCloud(userId);
        }
        if (mounted) setState("ready");
      } else {
        activatedFor.current = null;
        deactivateCloud();
        if (mounted) setState("no-session");
      }
    }

    supabase!.auth.getSession().then(({ data }) => handle(data.session));
    const { data: sub } = supabase!.auth.onAuthStateChange((_e, session) =>
      handle(session)
    );
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  if (state === "loading") {
    return (
      <div className="grid min-h-screen place-items-center text-muted">
        Wczytywanie…
      </div>
    );
  }
  if (state === "no-session") return <LoginScreen />;
  return <>{children}</>;
}
