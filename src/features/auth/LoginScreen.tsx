import { useState } from "react";
import { LogIn } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/Button";
import { Input, Field } from "@/components/ui/Input";
import { supabase } from "@/data/supabase/client";

export function LoginScreen() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || busy) return;
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) setErr(error.message);
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) setErr(error.message);
        else if (!data.session)
          setMsg("Konto utworzone. Sprawdź e-mail, aby potwierdzić rejestrację.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden px-4">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-24 left-1/2 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-brand-500/15 blur-3xl" />
      </div>

      <div className="w-full max-w-sm rounded-3xl bg-surface p-6 shadow-card">
        <Logo />
        <h1 className="mt-5 text-xl font-semibold tracking-tight text-ink">
          {mode === "signin" ? "Zaloguj się" : "Utwórz konto"}
        </h1>
        <p className="mt-0.5 text-sm text-muted">
          Twoje projekty są synchronizowane w chmurze.
        </p>

        <form onSubmit={submit} className="mt-5 space-y-3">
          <Field label="E-mail">
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="adres@email.pl"
              autoComplete="email"
              required
            />
          </Field>
          <Field label="Hasło">
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete={
                mode === "signin" ? "current-password" : "new-password"
              }
              required
            />
          </Field>

          {err && <p className="text-sm text-red-600">{err}</p>}
          {msg && <p className="text-sm text-emerald-600">{msg}</p>}

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={busy || !email || !password}
          >
            <LogIn size={18} />
            {mode === "signin" ? "Zaloguj" : "Zarejestruj"}
          </Button>
        </form>

        <button
          onClick={() => {
            setMode((m) => (m === "signin" ? "signup" : "signin"));
            setErr(null);
            setMsg(null);
          }}
          className="mt-4 w-full text-center text-sm text-muted hover:text-ink"
        >
          {mode === "signin"
            ? "Nie masz konta? Zarejestruj się"
            : "Masz już konto? Zaloguj się"}
        </button>
      </div>
    </div>
  );
}
