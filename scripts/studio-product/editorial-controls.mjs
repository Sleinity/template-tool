// Browser drivers use the same disclosure and recovery decisions as Studio users.
export async function revealPreset(select) {
  await select.waitFor({ state: "attached" });
  const summary = select.locator("xpath=ancestor::details[not(@open)]/summary");
  if (await summary.count()) await summary.click();
  return select;
}

export async function openFreshDecision(page) {
  await page.getByRole("button", { name: /^Continue draft · / }).waitFor();
  await page.getByRole("button", { name: /^Actions for / }).click();
  await page.getByRole("menuitem", { name: "Start fresh…" }).click();
}
