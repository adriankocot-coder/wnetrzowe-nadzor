import { useRef, useState } from "react";
import { QrCode, Upload, Trash2, Loader2, Palette, Check } from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/Button";
import { useSettings, setBusinessCard, setPalette } from "@/lib/settings";
import { PALETTES, applyPalette } from "@/lib/accent";
import { cn } from "@/lib/cn";

const MAX_DIM = 1600;

async function fileToDataUrl(file: File): Promise<string> {
  const raw = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
  // Downscale tylko jeśli bardzo duże — QR ma pozostać ostry.
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = raw;
  });
  if (img.width <= MAX_DIM && img.height <= MAX_DIM) return raw;
  const scale = MAX_DIM / Math.max(img.width, img.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return raw;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.92);
}

export function SettingsView() {
  const settings = useSettings();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setErr(null);
    try {
      const dataUrl = await fileToDataUrl(file);
      setBusinessCard(dataUrl);
    } catch {
      setErr("Nie udało się wczytać pliku (może być za duży).");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="min-h-full pb-16">
      <AppHeader title="Ustawienia" />

      <main className="mx-auto max-w-2xl space-y-6 px-4 py-4">
        {/* Kolor wiodący */}
        <section className="rounded-3xl bg-surface p-5 shadow-card">
          <h2 className="flex items-center gap-2 font-semibold text-ink">
            <Palette size={18} className="text-brand-600" /> Paleta kolorów
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            Wybierz zestaw kolorów aplikacji.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {PALETTES.map((p) => {
              const active = settings.paletteId === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => {
                    setPalette(p.id);
                    applyPalette(p.id);
                  }}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl border p-3 text-left transition",
                    active
                      ? "border-brand-600 bg-brand-500/5"
                      : "border-line hover:bg-inset"
                  )}
                >
                  <span className="flex -space-x-1.5">
                    {p.swatches.map((c, i) => (
                      <span
                        key={i}
                        className="h-6 w-6 rounded-full ring-2 ring-surface"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </span>
                  <span className="flex-1 font-medium text-ink">{p.name}</span>
                  {active && <Check size={18} className="text-brand-600" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* Wizytówka */}
        <section className="rounded-3xl bg-surface p-5 shadow-card">
          <h2 className="flex items-center gap-2 font-semibold text-ink">
            <QrCode size={18} className="text-brand-600" /> Wizytówka (kod QR vCard)
          </h2>
          <p className="mt-1 text-sm text-muted">
            Wgraj plik JPG/PNG z kodem QR zawierającym Twoją wizytówkę (vCard).
            Będzie dostępny w menu bocznym pod „Wizytówka" — do szybkiego
            zeskanowania przez kontrahenta.
          </p>

          <div className="mt-4">
            {settings.businessCardDataUrl ? (
              <div className="flex flex-col items-start gap-3">
                <img
                  src={settings.businessCardDataUrl}
                  alt="Wizytówka QR"
                  className="h-48 w-48 rounded-2xl border border-line object-contain bg-white p-2"
                />
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => fileRef.current?.click()}
                    disabled={busy}
                  >
                    <Upload size={16} /> Zmień
                  </Button>
                  <Button variant="ghost" onClick={() => setBusinessCard(null)}>
                    <Trash2 size={16} /> Usuń
                  </Button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => fileRef.current?.click()}
                disabled={busy}
                className="flex h-40 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-line text-muted hover:border-brand-500 hover:text-brand-600"
              >
                {busy ? (
                  <Loader2 size={26} className="animate-spin" />
                ) : (
                  <Upload size={26} />
                )}
                <span className="text-sm font-medium">
                  Wgraj plik z kodem QR
                </span>
              </button>
            )}
            {err && <p className="mt-2 text-sm text-red-600">{err}</p>}
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onFile}
          />
        </section>
      </main>
    </div>
  );
}
