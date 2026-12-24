/**
 * Capture les captures d'écran réelles du rapport (public/images/screens).
 *
 * Prérequis :
 *   - l'application tourne (ex. http://127.0.0.1:3001) avec PostgreSQL ;
 *   - la base contient les comptes de démonstration ;
 *   - Playwright Chromium installé (`npx playwright install chromium`).
 *
 * Usage : node scripts/capture-screenshots.cjs [baseUrl]
 */
const { chromium } = require("playwright");
const path = require("path");

(async () => {
  const base = process.argv[2] || "http://127.0.0.1:3001";
  const dir = path.join(__dirname, "..", "public", "images", "screens") + path.sep;
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  const log = [];
  const shot = async (name) => {
    await page.screenshot({ path: dir + name });
    log.push("shot " + name);
  };
  const api = context.request;

  async function login(email, password) {
    const r = await api.post(base + "/api/auth/login", { data: { email, password } });
    log.push(`login ${email} -> ${r.status()}`);
    return r.status();
  }
  async function req(method, urlPath, data) {
    const r = await api.fetch(base + urlPath, { method, data });
    let body = null;
    try {
      body = await r.json();
    } catch {
      body = null;
    }
    return { status: r.status(), body };
  }

  // 01 — Accueil (sans intro robot)
  await page.goto(base + "/", { waitUntil: "networkidle", timeout: 60000 });
  await page.evaluate(() => sessionStorage.setItem("sp_robot_seen", "1"));
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(2000);
  await shot("01-accueil.png");

  // 07 — Robot Sahbi + bulle de bienvenue
  await page.evaluate(() => sessionStorage.clear());
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(3400);
  await shot("07-robot.png");
  await page.evaluate(() => sessionStorage.setItem("sp_robot_seen", "1"));

  // 03 — Connexion
  await page.goto(base + "/login", { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(800);
  await shot("03-connexion.png");

  // 02 — Carte avec un parking sélectionné (puces de zones)
  await page.goto(base + "/carte", { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(3500);
  const rec = page.locator("main button").filter({ hasText: /Parking/i }).first();
  if (await rec.count()) {
    await rec.click();
    await page.waitForTimeout(2200);
    log.push("carte: parking clicked");
  } else {
    log.push("carte: parking NOT found");
  }
  const zoneChip = page.locator("main button", { hasText: /Zone Nord/i }).first();
  if (await zoneChip.count()) {
    await zoneChip.click();
    await page.waitForTimeout(900);
    log.push("carte: zone Nord selected");
  }
  await shot("02-carte.png");

  // Données de démonstration pour les captures client / agent
  const lotId = 1;
  await login("karim@smartpark.dz", "client123");
  const detail = await req("GET", `/api/parkings/${lotId}`);
  const zones = (detail.body && detail.body.zones) || {};
  const zoneEntry = Object.entries(zones).find(([, z]) => z.assignable >= 2);
  const zone = zoneEntry ? zoneEntry[0] : Object.keys(zones)[0];
  log.push("zone=" + zone + " detail=" + detail.status);

  // Karim : r3 payée par carte (reçu) puis r1 en attente (QR)
  const r3 = await req("POST", "/api/reservations", { lotId, durationMin: 60, zone });
  log.push("r3 create " + r3.status);
  const r3id = r3.body && r3.body.reservation && r3.body.reservation.id;
  if (r3id) {
    const ci = await req("PATCH", `/api/reservations/${r3id}`, { action: "checkin" });
    log.push("r3 checkin " + ci.status);
    const pay = await req("PATCH", `/api/reservations/${r3id}`, {
      action: "checkout",
      method: "cib",
      cardNumber: "4242424242424242",
    });
    log.push("r3 cib " + pay.status);
  }
  const r1 = await req("POST", "/api/reservations", { lotId, durationMin: 60, zone });
  log.push("r1 pending " + r1.status);

  // Lylia : demande d'encaissement espèces en attente au guichet
  await login("lylia@smartpark.dz", "client123");
  const r2 = await req("POST", "/api/reservations", { lotId, durationMin: 60, zone });
  log.push("r2 create " + r2.status);
  const r2id = r2.body && r2.body.reservation && r2.body.reservation.id;
  if (r2id) {
    const ci2 = await req("PATCH", `/api/reservations/${r2id}`, { action: "checkin" });
    log.push("r2 checkin " + ci2.status);
    const cash = await req("PATCH", `/api/reservations/${r2id}`, { action: "checkout", method: "especes" });
    log.push("r2 cash " + cash.status + " status=" + (cash.body && cash.body.status));
  }

  // 04 — Réservations client (Karim : QR en attente + historique avec reçu)
  await login("karim@smartpark.dz", "client123");
  await page.goto(base + "/reservations", { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(2200);
  await shot("04-reservations.png");

  // 05 — Administration (nouvel espace à onglets)
  await login("admin@smartpark.dz", "admin123");
  await page.goto(base + "/admin", { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(2600);
  await shot("05-admin.png");

  // 06 — Agent de guichet : demande espèces en attente
  await login("agent.central@smartpark.dz", "agent123");
  await page.goto(base + "/agent", { waitUntil: "networkidle", timeout: 60000 });
  await page.waitForTimeout(2600);
  await shot("06-agent.png");

  // 08 — Confirmation d'encaissement → reçu officiel
  const confirmBtn = page.getByRole("button", { name: /Encaisser/i }).first();
  if (await confirmBtn.count()) {
    await confirmBtn.click();
    await page.waitForTimeout(2400);
    await shot("08-recu.png");
    log.push("confirm clicked");
  } else {
    log.push("NO confirm button");
  }

  await browser.close();
  console.log(JSON.stringify({ errors, log }, null, 2));
})().catch((e) => {
  console.error("SCRIPT ERROR:", e.message);
  process.exit(1);
});
