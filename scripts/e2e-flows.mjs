import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createCollection, saveText, search } from "./e2e-client.mjs";

const base = process.argv[2] ?? "http://127.0.0.1:3000";
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
const empty = (page) => page.getByRole("heading", { name: "Your library is empty" }).waitFor();
const context = await browser.newContext();
try {
  const a = await context.newPage();
  const b = await context.newPage();
  await Promise.all([a.goto(base), b.goto(base)]);
  await Promise.all([empty(a), empty(b)]);

  const optionsA = {
    title: "Aurora handbook", tag: "aurora-only", collection: "Aurora collection",
    text: "Aurora equipment runs on a solar battery. The battery lasts six hours.",
  };
  const optionsB = {
    title: "Marigold handbook", tag: "marigold-only", collection: "Marigold collection",
    text: "Marigold seedlings thrive in sunny garden beds with good drainage.",
  };

  const libraryWrites = [];
  for (const page of [a, b]) {
    page.on("request", (request) => {
      if (new URL(request.url()).pathname.startsWith("/api/")) libraryWrites.push(request.url());
    });
  }
  for (const [page, options] of [[a, optionsA], [b, optionsB]]) {
    await createCollection(page, options.collection);
    await saveText(page, options);
    await page.getByRole("button", { name: options.title, exact: true }).waitFor();
  }
  await search(a, "Find", "solar");
  await a.getByRole("button", { name: optionsA.title, exact: true }).waitFor();
  await search(b, "Find", "drainage");
  await b.getByRole("button", { name: optionsB.title, exact: true }).waitFor();
  assert.deepEqual(libraryWrites, [], "pasted Save, collection changes and Find made no API requests");
  await search(b, "Find", "solar");
  await b.getByText("Nothing in your library matches", { exact: false }).waitFor();

  const questionA = "How long does the solar battery last?";
  const questionB = "Where do Marigold seedlings thrive?";
  for (const [page, fixture, answerText] of [
    [a, optionsA, "The battery lasts six hours."],
    [b, optionsB, "Marigolds thrive in sunny garden beds."],
  ]) {
    await page.route("**/api/ask", async (route) => {
      const input = route.request().postDataJSON();
      assert.ok(input.passages.length > 0);
      for (const passage of input.passages) {
        assert.equal(passage.title, fixture.title);
        assert.deepEqual(Object.keys(passage).sort(), ["saved", "text", "title"]);
      }
      await route.fulfill({ json: { answer: {
        status: "answered", segments: [{ kind: "fact", text: answerText, citations: [1] }],
        gaps: [], conflicts: [], followUps: [],
      } } });
    });
  }

  await search(a, "Ask", questionA);
  await search(b, "Ask", questionB);
  for (const [page, own, other, ownQuestion, otherQuestion] of [
    [a, optionsA, optionsB, questionA, questionB], [b, optionsB, optionsA, questionB, questionA],
  ]) {
    const citation = page.getByRole("button", { name: `Source 1: ${own.title}` });
    await citation.click();
    await page.getByRole("complementary", { name: "Source" }).getByText(own.text, { exact: true }).waitFor();
    await page.getByRole("button", { name: "Close panel" }).click();
    const rail = page.getByRole("navigation", { name: "Library filters" });
    const ownThread = rail.getByRole("button", { name: ownQuestion, exact: true });
    await rail.getByRole("button", { name: "New question" }).click();
    await ownThread.click();
    await citation.waitFor();
    for (const value of [other.title, other.tag, other.collection, otherQuestion]) {
      assert.equal(await page.getByText(value, { exact: true }).count(), 0, value);
    }
  }

  await search(a, "Find", "solar");
  await a.getByRole("button", { name: optionsA.title, exact: true }).click();
  const panel = a.getByRole("complementary", { name: "Bookmark details" });
  await panel.getByLabel("Title", { exact: true }).fill("Edited Aurora");
  await panel.getByRole("button", { name: "Save changes" }).click();
  await panel.getByRole("heading", { name: "Edited Aurora" }).waitFor();
  await panel.getByRole("button", { name: "Delete this bookmark" }).click();
  await a.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  await a.getByText("Nothing in your library matches", { exact: false }).waitFor();
  await search(b, "Find", "marigold");
  await b.getByRole("button", { name: optionsB.title, exact: true }).waitFor();

  const popupPromise = b.waitForEvent("popup");
  await b.evaluate((url) => window.open(url, "_blank"), base);
  const popup = await popupPromise;
  await empty(popup);
  await popup.close();

  // A new document pointing at a previously closed tab's URL has no saved state.
  await a.close();
  const fresh = await context.newPage();
  await fresh.goto(base);
  await empty(fresh);
  const restored = b.waitForEvent("load");
  await b.evaluate(() => dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
  await restored;
  await empty(b);
  await saveText(fresh, { ...optionsA, collection: undefined });
  await fresh.reload();
  await empty(fresh);

  for (const endpoint of ["bookmarks", "collections", "tags", "conversations", "search"]) {
    assert.equal((await context.request.get(`${base}/api/${endpoint}`)).status(), 404);
  }
  console.log("PASS: two-tab isolation, Save, Find, Ask UI/citations/history, edit/delete, opener tab, reload, and session-free routes");
} finally {
  await browser.close();
}
