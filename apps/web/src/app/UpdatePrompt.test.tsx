import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "../i18n/I18nProvider";
import { UpdatePrompt } from "./UpdatePrompt";

const sw = vi.hoisted(() => ({
  needRefresh: false,
  offlineReady: false,
  setNeedRefresh: vi.fn(),
  setOfflineReady: vi.fn(),
  updateServiceWorker: vi.fn(() => Promise.resolve()),
}));

vi.mock("virtual:pwa-register/react", () => ({
  useRegisterSW: () => ({
    needRefresh: [sw.needRefresh, sw.setNeedRefresh],
    offlineReady: [sw.offlineReady, sw.setOfflineReady],
    updateServiceWorker: sw.updateServiceWorker,
  }),
}));

afterEach(() => {
  cleanup();
  Object.assign(sw, { needRefresh: false, offlineReady: false });
});

const show = () =>
  render(
    <I18nProvider>
      <UpdatePrompt />
    </I18nProvider>,
  );

describe("update prompt", () => {
  it("asks before switching to a new version", () => {
    sw.needRefresh = true;
    show();
    expect(screen.getByRole("status").textContent).toContain("Есть новая версия");
    fireEvent.click(screen.getByRole("button", { name: "Обновить" }));
    expect(sw.updateServiceWorker).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Позже" }));
    expect(sw.setNeedRefresh).toHaveBeenCalledWith(false);
  });

  it("says once that the app works offline", () => {
    sw.offlineReady = true;
    show();
    expect(screen.getByRole("status").textContent).toContain("без интернета");
    fireEvent.click(screen.getByRole("button", { name: "Понятно" }));
    expect(sw.setOfflineReady).toHaveBeenCalledWith(false);
  });

  it("shows nothing while there is no news", () => {
    show();
    expect(screen.queryByRole("status")).toBeNull();
  });
});
