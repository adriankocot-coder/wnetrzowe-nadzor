# Supabase + PWA — konfiguracja

Aplikacja działa **bez żadnej konfiguracji** w trybie lokalnym (dane w
`localStorage` przeglądarki). Aby włączyć **logowanie + synchronizację w chmurze
+ pracę na wielu urządzeniach**, podłącz Supabase:

## 1. Utwórz projekt Supabase
1. Wejdź na https://supabase.com → **New project** (darmowy plan wystarczy).
2. Po utworzeniu otwórz **Project Settings → API** i skopiuj:
   - **Project URL** (np. `https://xxxx.supabase.co`)
   - **anon public** key

## 2. Utwórz tabelę i polityki
Supabase Studio → **SQL Editor** → wklej zawartość pliku
[`supabase/schema.sql`](supabase/schema.sql) → **Run**.

## 3. Ustaw zmienne środowiskowe
Skopiuj `.env.example` do `.env` i uzupełnij:

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
```

Zrestartuj serwer dev (`npm run dev`) — pojawi się ekran logowania.

## 4. Logowanie
- Domyślnie Supabase wymaga potwierdzenia e-mail przy rejestracji.
  Możesz to wyłączyć: **Authentication → Providers → Email → "Confirm email" = off**
  (wygodne dla jednego użytkownika).
- Pierwsze logowanie **migruje** dane lokalne do chmury. Kolejne urządzenia
  pobierają dane z chmury.

## Jak to działa
- Cała baza zapisywana jest jako jeden rekord JSONB per użytkownik (`app_state`),
  zabezpieczony RLS (każdy widzi tylko swoje dane).
- Lokalny `localStorage` pełni rolę **cache offline** — aplikacja działa bez sieci,
  a zmiany synchronizują się z chmurą po odzyskaniu połączenia.

## PWA (instalacja na telefonie / offline)
- Po zbudowaniu (`npm run build`) i wdrożeniu po **HTTPS** aplikację można
  zainstalować (Chrome/Android: „Dodaj do ekranu głównego"; iOS Safari:
  „Udostępnij → Dodaj do ekranu głównego").
- Service worker cache'uje powłokę aplikacji → działa offline.
- W trybie dev PWA jest nieaktywne; testuj przez `npm run build && npm run preview`.
