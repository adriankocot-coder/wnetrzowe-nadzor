import { useEffect, useRef, useState } from "react";
import {
  QrCode,
  Upload,
  Trash2,
  Loader2,
  Palette,
  Check,
  DatabaseBackup,
  Download,
  History,
  Plus,
} from "lucide-react";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/Button";
import { useSettings, setBusinessCard, setPalette } from "@/lib/settings";
import { PALETTES, applyPalette } from "@/lib/accent";
import { cn } from "@/lib/cn";
import {
  createBackup,
  getBackup,
  listBackups,
  restoreBackup,
  type BackupMeta,
} from "@/data/backup";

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

        <BackupsSection />
      </main>
    </div>
  );
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Kopie zapasowe projektów — tworzone automatycznie co 12 godzin
// (IndexedDB, ostatnie 14 kopii). Tu: podgląd, ręczna kopia,
// przywracanie i pobranie pliku JSON.
function BackupsSection() {
  const [backups, setBackups] = useState<BackupMeta[]>([]);
  const [busy, setBusy] = useState(false);

  async function reload() {
    try {
      setBackups(await listBackups());
    } catch {
      /* brak IndexedDB — sekcja pokaże pustą listę */
    }
  }

  useEffect(() => {
    reload();
  }, []);

  async function makeNow() {
    setBusy(true);
    try {
      await createBackup();
      await reload();
    } finally {
      setBusy(false);
    }
  }

  async function restore(meta: BackupMeta) {
    const when = new Date(meta.at).toLocaleString("pl-PL");
    if (
      !confirm(
        `Przywrócić kopię z ${when}? Obecne dane zostaną zastąpione danymi z kopii.`
      )
    )
      return;
    const ok = await restoreBackup(meta.at);
    if (ok) location.reload();
  }

  async function download(meta: BackupMeta) {
    const data = await getBackup(meta.at);
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `kopia-zapasowa-${meta.at.slice(0, 16).replace(/[T:]/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="rounded-3xl bg-surface p-5 shadow-card">
      <h2 className="flex items-center gap-2 font-semibold text-ink">
        <DatabaseBackup size={18} className="text-brand-600" /> Kopie zapasowe
      </h2>
      <p className="mt-1 text-sm text-muted">
        Kopia wszystkich projektów tworzy się automatycznie co 12 godzin
        (przechowywane są ostatnie 14 kopii). Możesz też utworzyć ją ręcznie,
        pobrać jako plik lub przywrócić.
      </p>

      <div className="mt-4">
        <Button variant="secondary" onClick={makeNow} disabled={busy}>
          {busy ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Plus size={16} />
          )}
          Utwórz kopię teraz
        </Button>
      </div>

      {backups.length > 0 && (
        <ul className="mt-4 divide-y divide-line rounded-2xl border border-line">
          {backups.map((b) => (
            <li key={b.at} className="flex items-center gap-3 px-3.5 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink">
                  {new Date(b.at).toLocaleString("pl-PL")}
                </p>
                <p className="text-xs text-faint">
                  {b.projectCount}{" "}
                  {b.projectCount === 1 ? "projekt" : "projektów"} ·{" "}
                  {formatSize(b.sizeBytes)}
                </p>
              </div>
              <button
                onClick={() => download(b)}
                aria-label="Pobierz kopię"
                title="Pobierz plik JSON"
                className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-inset hover:text-ink"
              >
                <Download size={16} />
              </button>
              <button
                onClick={() => restore(b)}
                aria-label="Przywróć kopię"
                title="Przywróć tę kopię"
                className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-inset hover:text-ink"
              >
                <History size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
