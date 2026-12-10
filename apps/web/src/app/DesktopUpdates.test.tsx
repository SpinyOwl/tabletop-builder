import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { createMemoryPlatform, type AvailableUpdate } from "@ttb/platform";
import { renderApp } from "../test/renderApp";

afterEach(cleanup);

function withUpdates(...answers: (AvailableUpdate | null | Error)[]) {
  const check = vi.fn(async () => {
    const answer = answers.shift() ?? null;
    if (answer instanceof Error) throw answer;
    return answer;
  });
  return { platform: { ...createMemoryPlatform(), updates: { check } }, check };
}

const release = (install = vi.fn(async () => undefined)) => ({
  version: "1.2.0",
  install,
});

function checkFromMenu() {
  fireEvent.click(screen.getByRole("button", { name: "Меню" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "Проверить обновления…" }));
}

describe("desktop updates", () => {
  it("offers a release found at start and installs it when asked", async () => {
    const update = release();
    renderApp("/", withUpdates(update).platform);
    expect(await screen.findByText("Доступна версия 1.2.0.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Обновить и перезапустить" }));
    expect(update.install).toHaveBeenCalled();
    expect(await screen.findByText("Загрузка версии 1.2.0…")).toBeTruthy();
  });

  it("stays quiet at start when the check fails, and puts off an update with Later", async () => {
    const { platform, check } = withUpdates(new Error("offline"), release());
    renderApp("/", platform);
    await waitFor(() => expect(check).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("status")).toBeNull();
    checkFromMenu();
    fireEvent.click(await screen.findByRole("button", { name: "Позже" }));
    expect(screen.queryByText(/Доступна версия/)).toBeNull();
  });

  it("says so when the app is up to date or the check fails", async () => {
    renderApp("/", withUpdates(null, null, new Error("offline")).platform);
    checkFromMenu();
    expect(await screen.findByText(/У вас последняя версия/)).toBeTruthy();
    checkFromMenu();
    expect(await screen.findByText("Не удалось обновить: offline")).toBeTruthy();
  });
});
