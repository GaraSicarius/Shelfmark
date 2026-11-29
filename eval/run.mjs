// Browser evaluation. Run against a local app with the desired AI configuration.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import { createCollection, saveText, search } from "../scripts/e2e-client.mjs";

const base = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const fixtures = JSON.parse(await readFile(new URL("./fixtures.json", import.meta.url), "utf8"));
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
const find = [];
const ask = [];

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(base);
  for (const name of new Set(fixtures.documents.map((doc) => doc.collection).filter(Boolean))) {
    await createCollection(page, name);
  }
  for (const doc of fixtures.documents) {
    await saveText(page, { ...doc, tag: doc.tags.join(", ") });
  }

  const keys = new Map(fixtures.documents.map((doc) => [doc.title, doc.key]));
  for (const fixture of fixtures.find) {
    await search(page, "Find", fixture.query);
    await page.locator(".semantic-note, .empty-state").first().waitFor();
    const titles = await page.locator("main .row-title").allTextContents();
    const ranked = titles.map((title) => keys.get(title.trim()) ?? title.trim());
    const expectedRanks = Object.fromEntries(fixture.expect.map((key) => [key, ranked.indexOf(key) + 1 || null]));
    find.push({ ...fixture, ranked, expectedRanks });
  }

  for (const fixture of fixtures.ask) {
    await page.getByRole("navigation").getByRole("button", { name: "New question" }).click();
    await search(page, "Ask", fixture.question);
    const outcome = page.locator(".exchange").locator(".answer-segments, .insufficient, .matched-passages, .error-box");
    await outcome.first().waitFor();
    const citations = await page.locator(".exchange .cite, .exchange .row-title").allTextContents();
    ask.push({ ...fixture, observed: await outcome.allTextContents(), citations });
  }
} finally {
  await browser.close();
}

await mkdir(".data/evidence", { recursive: true });
await writeFile(".data/evidence/eval-results.json", JSON.stringify({ base, find, ask }, null, 2));
console.log("Full results: .data/evidence/eval-results.json");
