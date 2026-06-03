# Asystent Nadzoru

Lekka, mobile-first aplikacja (PWA-ready SPA) do notatek i dokumentacji z nadzorów autorskich.

## Stack
- React 18 + Vite + TypeScript
- Tailwind CSS (komponenty w stylu shadcn, duże dotykowe elementy)
- React Router (SPA)
- lucide-react (ikony)
- Warstwa danych: repozytorium nad `localStorage` (iteracja 1) → docelowo **Supabase** (Postgres + Auth + Storage + RLS)

## Uruchomienie
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # produkcyjny build (tsc + vite)
```

## Status iteracji
**Iteracja 1 (gotowa): tylko frontend, dane lokalne.**
- ✅ Dashboard: lista kafelkowa, wyszukiwarka, filtry (aktywne/archiwalne/wszystkie), FAB „Nowy projekt"
- ✅ Projekt: dane podstawowe, edycja, archiwizacja, sticky taby
- ✅ Pomieszczenia (nazwa + metraż, suma m²)
- ✅ Kontakty (inwestor / wykonawcy, telefon i e-mail jako linki tel:/mailto:)

**Iteracja 2 (gotowa): moduł Raporty wizyt.**
- ✅ Timeline raportów grupowany po miesiącach (sortowanie po terminie/dacie)
- ✅ Formularz (pkt 2.1): etap prac, pomieszczenie, temat, ustalenie, osoba odpowiedzialna, termin
- ✅ Załączniki — zdjęcia (auto-downscaling przez canvas) i pliki
- ✅ Tagi raportu, kolor terminu (przeterminowane na czerwono)
- ✅ Szybki podgląd raportu inline (rozwijana karta, bez osobnego ekranu)

**Iteracja 3 (gotowa): moduł Decyzje projektowe.**
- ✅ Auto-numeracja per projekt (max+1, edytowalna w formularzu)
- ✅ Formularz (pkt 2.2): numer, data, pomieszczenie, decyzja, powód, zatwierdził (select z kontaktów)
- ✅ Lista sortowana po numerze malejąco
- ✅ Filtr po pomieszczeniu (chipy, tylko pomieszczenia z decyzjami + „Bez pomieszczenia")

**Iteracja 4 (gotowa): moduł Tematy otwarte.**
- ✅ Auto-numeracja per projekt, formularz (pkt 2.3): nr, temat, opis, odpowiedzialny, termin, status
- ✅ Statusy RAG: Otwarte (czerwony) / W toku (bursztyn) / Zamknięte (zielony)
- ✅ Szybka zmiana statusu inline — segmentowane pile na karcie (1 tap ustawia status)
- ✅ Filtr po statusie z licznikami, sort (zamknięte na dole, reszta wg numeru malejąco)
- ✅ Przeterminowany termin na czerwono, zamknięty temat wyszarzony/przekreślony

**Iteracja 5 (gotowa): moduł Odbiory projektowe.** ✅ Wszystkie 4 moduły z pkt 2 kompletne.
- ✅ Pomieszczenia → checklisty 16 elementów (z `ACCEPTANCE_TEMPLATE`)
- ✅ Status per element: Zgodne / Częściowo / Nie (RAG) + uwagi (textarea) + data odbioru
- ✅ Kopiowanie odbioru do innych pomieszczeń (po nazwie elementu)
- ✅ Widok zbiorczy: rollup projektu + pasek postępu RAG per pomieszczenie
- ✅ Rozpoczynanie odbioru na żądanie, data odbioru pomieszczenia

**Iteracja 6 (gotowa): UX/UI + funkcje przekrojowe.**
- ✅ Design system na tokenach CSS (canvas/surface/ink/muted/line) + **dark mode** (przełącznik, zapis, bez migotania)
- ✅ Typografia **Inter** (lokalny `@fontsource/inter`, offline-friendly), lżejsze obramowania i cienie
- ✅ **Menu boczne** (drawer): Projekty / Szukaj / Historia zmian + przełącznik motywu
- ✅ **Logo** (placeholder — serduszko) w menu bocznym
- ✅ **Wyszukiwarka globalna** — po wszystkich encjach, wyniki pogrupowane, podświetlenie frazy, kontekst projektu
- ✅ **Historia zmian (audit log)** — logowanie create/update/delete w repozytorium, grupowanie po dniu, filtr po projekcie
- ✅ **Eksport PDF raportów** — stylowany dokument do druku (ukryty iframe → „Zapisz jako PDF"), poprawne polskie znaki

> Uwaga dev: zmiana `tailwind.config.js` wymaga restartu serwera dev (Tailwind cache).

**Iteracja 7 (gotowa): dopracowanie funkcji + odświeżenie UI.**
- ✅ Raporty: filtr po tagach (chipy)
- ✅ Eksport PDF: arkusz z zakresem dat (od-do) i wyborem sekcji (Raporty/Decyzje/Tematy/Odbiory)
- ✅ Odbiory: tryb **Edytuj** (dodawanie/usuwanie pozycji checklisty; domyślne 16 zostaje)
- ✅ Odbiory: czytelne statusy ikonowe — ✓ Zgodne / ◐ Częściowo / ✕ Nie (kolor + legenda) zamiast „Zg./Cz./Nie"
- ✅ Menu boczne: rozwijane „Projekty" → lista projektów; pozycje Wizytówka i Ustawienia
- ✅ **Wizytówka** (kod QR vCard): wgrywana w Ustawieniach (`/ustawienia`, localStorage), podgląd pełnoekranowy z menu
- ✅ Nowy, lżejszy kierunek wizualny: karty bez obramowań „unoszące się" na miękkim cieniu, większy promień, więcej oddechu

**Iteracja 8 (gotowa): dopieszczenie.**
- ✅ Neutralna paleta (szarości zinc + stonowany grafitowo-indygo akcent); statusy RAG pozostają kolorowe (semantyka)
- ✅ Kontakty: ikona edycji + szybkie udostępnianie (vCard / Web Share / schowek)
- ✅ Tematy zamknięte oddzielone separatorem „ZAMKNIĘTE"
- ✅ Odbiory: status „Częściowo" jako wypełnione pół-koło (◐) zamiast outline
- ✅ Zarchiwizowane projekty nie pojawiają się w menu bocznym
- ✅ Branding „Asystent Nadzoru" → „wnetrzowe.pl"
- ✅ Etykieta „Termin" → „Data" w całej aplikacji

**Iteracja 9 (gotowa).**
- ✅ Eksport PDF filtruje pozycje wg DATY EDYCJI (`updatedAt`) w podanym zakresie — dotyczy też Odbiorów (updatedAt pomieszczenia bumpowane przy każdej zmianie pozycji/daty)
- ✅ Wybór koloru wiodącego w Ustawieniach (presety: #4923cc, #63f132, #49e7f8, #bef54c, #6986f9, #ff5c06); skala generowana z bazy + kontrastowy `--brand-ink` (jasne akcenty → ciemny tekst)
- ✅ Sekcja „Dokumentacja" (linki Google Drive) i „Listy" (linki Kislist) w zakładce Dane
- ✅ Kolor podstawowy domyślnie #4923cc (fiolet)

**Iteracja 10 (gotowa).**
- ✅ Palety wielokolorowe (Ustawienia): Podstawowa (fiolet), Niebieska, Zielona, Grafitowa — każda mapuje zestaw kolorów na skalę brand + kontrastowy tekst
- ✅ Linki (Dokumentacja/Listy): pola nazwa/URL zwinięte za przyciskiem „+ Dodaj link"
- ✅ Ekran powitalny (`/`) z delikatnym tłem, powitaniem i szybkim wyborem projektu; pełna lista z filtrami przeniesiona na `/projekty`

**Iteracja 11 (gotowa): Supabase + PWA.**
- ✅ **PWA**: vite-plugin-pwa, manifest (`wnetrzowe.pl`, #4923cc), ikona SVG, service worker (precache app shell → offline), apple-touch. Build generuje `sw.js` + `manifest.webmanifest`.
- ✅ **Supabase (opcjonalnie)**: logowanie e-mail/hasło + synchronizacja w chmurze. Cała baza jako JSONB per użytkownik (`app_state` + RLS). Bez `.env` aplikacja działa lokalnie (localStorage) bez logowania.
- ✅ **Offline-first**: localStorage = cache offline + mirror; chmura synchronizuje po odzyskaniu sieci. Repo bez zmian (warstwa storage: cache w pamięci + push/pull).
- 📄 Konfiguracja: [`SETUP-SUPABASE.md`](SETUP-SUPABASE.md), schemat: [`supabase/schema.sql`](supabase/schema.sql), zmienne: `.env.example`.

## Architektura danych
Wszystkie encje (Project, Room, Contact, VisitReport, DesignDecision, OpenTopic,
AcceptanceRoom/Item) zdefiniowane w `src/types/index.ts`. Komponenty NIE dotykają
warstwy danych bezpośrednio — wszystko przez `src/data/repository.ts`. Aby przejść
na Supabase, podmienia się tylko implementacje w repozytorium (sygnatury bez zmian).

## Struktura
```
src/
  types/          modele danych (wszystkie encje)
  data/           storage (localStorage), repository (CRUD), seed (dane demo)
  components/ui/  Button, Input/Textarea/Select, Badge, Sheet, Fab
  components/     AppHeader (sticky + breadcrumb 1-poziomowy)
  features/projects/  Dashboard, ProjectCard, ProjectForm, ProjectDetail,
                      ProjectOverview, RoomsEditor, ContactsEditor
  router.tsx      trasy SPA
```
