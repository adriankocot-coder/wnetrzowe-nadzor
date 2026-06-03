import { loadDb, saveDb } from "./storage";
import { repo } from "./repository";

const SEED_FLAG = "asystent-nadzoru/seeded/v1";

// Jednorazowe dane demonstracyjne, aby aplikacja nie była pusta przy
// pierwszym uruchomieniu. Uruchamiane raz (flaga w localStorage).
export async function seedIfEmpty(): Promise<void> {
  if (localStorage.getItem(SEED_FLAG)) return;
  const db = loadDb();
  if (db.projects.length > 0) {
    localStorage.setItem(SEED_FLAG, "1");
    return;
  }

  const p1 = await repo.createProject({
    name: "Apartament Mokotów",
    location: "ul. Puławska 120, Warszawa",
  });
  await repo.addRoom(p1.id, { name: "Salon", areaM2: 32 });
  await repo.addRoom(p1.id, { name: "Kuchnia", areaM2: 14 });
  await repo.addRoom(p1.id, { name: "Sypialnia", areaM2: 18 });
  await repo.addRoom(p1.id, { name: "Łazienka", areaM2: 7.5 });
  await repo.addContact(p1.id, {
    type: "investor",
    company: null,
    person: "Anna Kowalska",
    phone: "601 234 567",
    email: "anna.kowalska@example.com",
    role: "Inwestor",
  });
  await repo.addContact(p1.id, {
    type: "contractor",
    company: "BudMax Sp. z o.o.",
    person: "Piotr Nowak",
    phone: "602 111 222",
    email: "p.nowak@budmax.pl",
    role: "Kierownik budowy",
  });

  const p2 = await repo.createProject({
    name: "Dom Wilanów",
    location: "ul. Klimczaka 5, Warszawa",
  });
  await repo.addRoom(p2.id, { name: "Hol", areaM2: 12 });
  await repo.addRoom(p2.id, { name: "Gabinet", areaM2: 16 });
  await repo.setProjectStatus(p2.id, "archived");

  const db2 = loadDb();
  saveDb(db2);
  localStorage.setItem(SEED_FLAG, "1");
}
