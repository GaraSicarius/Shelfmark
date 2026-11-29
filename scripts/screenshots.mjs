// Screenshot run for Shelfmark. Usage:
//   npm run dev  (in another terminal)
//   node scripts/screenshots.mjs [baseUrl]
// Writes PNGs to .data/evidence/screens/.

import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright";
import { createCollection, saveText } from "./e2e-client.mjs";

const BASE = process.argv[2] ?? "http://localhost:3000";
const OUT = path.resolve(".data/evidence/screens");

async function seed(page) {
  const collection = "Test collection: courses";
  await createCollection(page, collection);

  const docs = [
    {
      title: "Test note: AWS certification course",
      text: "A free, self-paced course covering the AWS certification exam. It covers exam domains, practice questions, and study plans. The course includes four modules with a short quiz at the end of each one. ".repeat(8),
      tags: ["aws", "course"],
    },
    {
      title: "Test note: Sourdough starter guide",
      text: "A beginner's guide to sourdough starter: feed daily with equal weights of flour and water, keep at room temperature for a week, then refrigerate. Discard half before each feeding. ".repeat(8),
      tags: ["baking"],
    },
    {
      title: "Test note: Lisbon itinerary",
      text: "A three-day Lisbon itinerary: Alfama and the castle on day one, Belem for the monastery and pastries on day two, and a day trip to Sintra for the palaces on day three. ".repeat(8),
      tags: ["travel"],
    },
  ];

  for (const doc of docs) {
    await saveText(page, { ...doc, tag: doc.tags.join(", "), collection });
  }
}

async function shot(page, name) {
  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log(`saved ${name}.png`);
}

async function capture(browser, { width, height, prefix }) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();

  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await seed(page);
  await page.waitForSelector(".rows .row-title", { timeout: 60_000 });
  await shot(page, `${prefix}-library`);

  // Find results for "course".
  await page.fill(".search-input", "course");
  await page.getByRole("button", { name: "Find", exact: true }).click();
  await page.waitForSelector(".row-excerpt", { timeout: 30_000 });
  await shot(page, `${prefix}-find`);

  // Ask with an unrelated question -> insufficient state.
  await page.locator(".mode-switch label", { hasText: "Ask" }).click();
  await page.fill(".search-input", "What do my sources say about quantum computing?");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await page.waitForSelector(".insufficient h2", { timeout: 60_000 });
  await shot(page, `${prefix}-ask-insufficient`);

  // Ask with a related question -> 503 ai_unavailable (no AI key configured).
  await page.fill(".search-input", "Is the AWS course free?");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await page.waitForSelector(".matched-passages", { timeout: 60_000 });
  await shot(page, `${prefix}-ask-unavailable`);

  // Open a source panel from a matched passage; give the 0.45 s highlight
  // sweep time to finish before the shot.
  await page.locator(".matched-passages .row-title").first().click();
  await page.waitForSelector(".panel .passage", { timeout: 30_000 });
  await page.waitForTimeout(600);
  await shot(page, `${prefix}-source-panel`);
  // The panel is full-screen on mobile — close it before driving the page.
  await page.locator(".panel").getByRole("button", { name: "Close panel" }).click();

  // Stub the model's numbered citations; the tab maps them to its passages.
  const stubAnswer = {
    answer: {
      status: "answered",
      segments: [
        {
          kind: "fact",
          text: "Test answer: the AWS course is free and self-paced.",
          citations: [1],
        },
        {
          kind: "suggestion",
          text: "Test answer: work through the practice questions first.",
          citations: [1],
        },
        {
          kind: "interpretation",
          text: "Test answer: this looks like solid exam prep material.",
          citations: [],
          uncited: true,
        },
      ],
      conflicts: [
        {
          description: "Test answer: sources disagree on how deep the quizzes go.",
          citations: [1],
        },
      ],
      gaps: ["Test answer: what the certificate costs is not stated."],
      followUps: [
        "Test answer: what modules does it include?",
        "Test answer: how long does it take?",
      ],
    },
  };
  await page.route("**/api/ask", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(stubAnswer),
    }),
  );
  await page.fill(".search-input", "Test answer: is the course worth taking?");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await page.waitForSelector(".answer-segments .segment.fact", { timeout: 30_000 });
  await shot(page, `${prefix}-ask-answered`);

  // Citation tab [1] opens the source panel on the highlighted passage.
  await page.locator(".cite").first().click();
  await page.waitForSelector(".panel .passage", { timeout: 30_000 });
  await page.waitForTimeout(600);
  await shot(page, `${prefix}-answer-citation`);
  await page.unroute("**/api/ask");

  // Detail panel for the first bookmark (close the source panel first — it
  // covers the whole viewport on mobile).
  await page.locator(".panel").getByRole("button", { name: "Close panel" }).click();
  await page.locator(".mode-switch label", { hasText: "Find" }).click();
  await page.fill(".search-input", "");
  await page.getByRole("button", { name: "Find", exact: true }).click();
  await page.waitForSelector(".rows .row-title", { timeout: 30_000 });
  await page.locator(".rows .row-title").first().click();
  await page.waitForSelector(".panel .detail-form", { timeout: 30_000 });
  await shot(page, `${prefix}-detail-panel`);

  // Save dialog (close the panel first — it covers the header on mobile).
  await page.locator(".panel").getByRole("button", { name: "Close panel" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.waitForSelector("dialog[open] .dialog-inner", { timeout: 15_000 });
  await shot(page, `${prefix}-save-dialog`);

  await context.close();
}

async function main() {
  await mkdir(OUT, { recursive: true });

  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
  try {
    await capture(browser, { width: 1440, height: 900, prefix: "desktop" });
    await capture(browser, { width: 390, height: 844, prefix: "mobile" });
  } finally {
    await browser.close();
  }
  console.log("done");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
