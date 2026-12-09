import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, render, renderHook, screen } from "@testing-library/react";
import { I18nProvider } from "./I18nProvider";
import { format } from "./locale";
import { MESSAGES } from "./messages";
import { useI18n } from "./useI18n";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

function Probe() {
  const { t, locale, setLocale } = useI18n();
  return (
    <button type="button" onClick={() => setLocale(locale === "ru" ? "en" : "ru")}>
      {t("theme.label")}
    </button>
  );
}

describe("i18n", () => {
  it("has the same keys in every language", () => {
    expect(Object.keys(MESSAGES.en).sort()).toEqual(Object.keys(MESSAGES.ru).sort());
  });

  it("fills placeholders and keeps unknown ones", () => {
    expect(format("{a} and {b}", { a: 1 })).toBe("1 and {b}");
    expect(format("plain")).toBe("plain");
  });

  it("starts in Russian, switches language and remembers it", () => {
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    const button = screen.getByRole("button");
    expect(button.textContent).toBe("Тема");
    act(() => button.click());
    expect(button.textContent).toBe("Theme");
    expect(document.documentElement.lang).toBe("en");
    expect(localStorage.getItem("ttb:locale")).toBe("en");
  });

  it("restores the saved language", () => {
    localStorage.setItem("ttb:locale", "en");
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByRole("button").textContent).toBe("Theme");
  });

  it("requires the provider", () => {
    expect(() => renderHook(() => useI18n())).toThrow(/I18nProvider/);
  });
});
