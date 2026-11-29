export async function saveText(page, { title, text, tag, collection }) {
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Save to your library" });
  await dialog.getByRole("tab", { name: "Paste text" }).click();
  await dialog.getByLabel("Title", { exact: true }).fill(title);
  await dialog.getByLabel("Text", { exact: true }).fill(text);
  if (tag) await dialog.getByLabel("Tags (comma-separated)").fill(tag);
  if (collection) await dialog.getByLabel("Collection").selectOption({ label: collection });
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await dialog.waitFor({ state: "hidden" });
}

export async function createCollection(page, name) {
  const rail = page.getByRole("navigation", { name: "Library filters" });
  const narrow = !(await rail.isVisible());
  if (narrow) await page.getByRole("button", { name: "Open filters" }).click();
  const area = narrow ? page.getByRole("dialog", { name: "Filters" }) : rail;
  await area.getByRole("button", { name: "New collection" }).click();
  await area.getByRole("textbox", { name: "New collection name" }).fill(name);
  await area.getByRole("button", { name: "Add", exact: true }).click();
  await area.getByRole("button", { name: new RegExp(name) }).first().waitFor();
  if (narrow) await page.keyboard.press("Escape");
}

export async function search(page, mode, text) {
  await page.locator(".mode-switch label").filter({ hasText: mode }).click();
  await page.locator(".search-input").fill(text);
  await page.getByRole("button", { name: mode, exact: true }).click();
}
