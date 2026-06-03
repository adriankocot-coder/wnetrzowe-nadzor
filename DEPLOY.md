# Wdrożenie live — krok po kroku

Aplikacja to statyczny build Vite (folder `dist/`). Najprościej hostować na
**Vercel** lub **Netlify** (darmowe, HTTPS, idealne pod PWA). Poniżej Vercel
przez GitHub (rekomendowane), na końcu szybsze alternatywy.

> Wymagania: konto GitHub + konto Vercel (logowanie przez GitHub).
> Opcjonalnie projekt Supabase — patrz `SETUP-SUPABASE.md`.

---

## A. Wrzuć kod na GitHub

W folderze projektu (`asystent-nadzoru`):

```bash
git init
git add .
git commit -m "wnetrzowe.pl — pierwsza wersja"
```

Utwórz pustе repozytorium na https://github.com/new (np. `wnetrzowe-nadzor`,
prywatne). Potem:

```bash
git branch -M main
git remote add origin https://github.com/TWOJ_LOGIN/wnetrzowe-nadzor.git
git push -u origin main
```

> `.gitignore` już pomija `node_modules`, `dist` i `.env` — sekrety nie trafią do repo.

---

## B. Wdróż na Vercel

1. Wejdź na https://vercel.com → zaloguj się przez GitHub.
2. **Add New… → Project** → wybierz repozytorium `wnetrzowe-nadzor` → **Import**.
3. Vercel wykryje Vite automatycznie. Ustawienia (zwykle same się uzupełnią):
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. (Opcjonalnie — chmura) rozwiń **Environment Variables** i dodaj:
   - `VITE_SUPABASE_URL` = `https://xxxx.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = `eyJhbGc...`
5. **Deploy**. Po ~minucie dostaniesz adres `https://twoj-projekt.vercel.app`.

Plik `vercel.json` (jest już w repo) sprawia, że odświeżenie na `/projekty`,
`/ustawienia` itd. działa poprawnie (SPA fallback).

> Każdy `git push` na `main` = automatyczny nowy deploy.

---

## C. (Jeśli używasz Supabase) — uzupełnij po wdrożeniu

1. Uruchom `supabase/schema.sql` w SQL Editor (jeśli jeszcze nie).
2. Supabase → **Authentication → URL Configuration**:
   - **Site URL:** `https://twoj-projekt.vercel.app`
   - **Redirect URLs:** dodaj `https://twoj-projekt.vercel.app/**`
   (potrzebne do linków potwierdzających e-mail).
3. Wygodne dla jednej osoby: **Authentication → Providers → Email** →
   wyłącz „Confirm email" (logowanie od razu po rejestracji).
4. Jeśli env-y dodajesz po pierwszym deployu → w Vercel **Deployments → Redeploy**
   (zmienne `VITE_*` są wczytywane przy buildzie).

---

## D. Własna domena (opcjonalnie)
Vercel → projekt → **Settings → Domains → Add** → wpisz domenę i ustaw
rekordy DNS wg instrukcji Vercel. HTTPS skonfiguruje się automatycznie.

---

## Alternatywy (bez GitHuba)

### Netlify (przeciągnij i upuść)
```bash
npm run build
```
Wejdź na https://app.netlify.com/drop i przeciągnij folder `dist/`.
(Dla env-ów/Supabase lepiej połączyć repo — wtedy zadziała `netlify.toml`.)

### Vercel CLI
```bash
npm i -g vercel
vercel            # pierwszy raz: konfiguracja
vercel --prod     # publikacja produkcyjna
```
Env-y dodasz: `vercel env add VITE_SUPABASE_URL` itd.

---

## Po wdrożeniu — sprawdź
- Otwórz adres na telefonie → menu „Dodaj do ekranu głównego" (instalacja PWA).
- Tryb offline: po pierwszym wejściu aplikacja działa bez sieci.
- Jeśli chmura: zarejestruj konto, dodaj projekt, sprawdź na drugim urządzeniu.
