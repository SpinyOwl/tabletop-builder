import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createProject } from "@ttb/core";
import { createMemoryPlatform, type Platform } from "@ttb/platform";
import { I18nProvider } from "../../i18n/I18nProvider";
import { PlatformContext } from "../../platform/context";
import { ProjectStoreContext } from "../../state/context";
import { createProjectStore } from "../../state/projectStore";
import { UPLOAD_OPTION } from "../../resources/useUploads";
import { FontField } from "./FontField";

afterEach(cleanup);

function renderField(platform: Platform, value: string) {
  const store = createProjectStore(platform);
  const project = createProject("Spells");
  project.fonts = [
    { family: "Cinzel", asset: "a1", source: "upload", weight: 400, style: "normal" },
  ];
  store.getState().open(project);
  const chosen: string[] = [];
  render(
    <PlatformContext value={platform}>
      <ProjectStoreContext value={store}>
        <I18nProvider>
          <FontField value={value} onChange={(f) => chosen.push(f)} />
        </I18nProvider>
      </ProjectStoreContext>
    </PlatformContext>,
  );
  return chosen;
}

const groups = () =>
  [...document.querySelectorAll("optgroup")].map((g) => [
    g.label,
    [...g.querySelectorAll("option")].map((o) => o.value),
  ]);

function desktopFonts(): Platform {
  const memory = createMemoryPlatform();
  return {
    ...memory,
    fonts: {
      listSystemFonts: async () => ["Arial", "Georgia", "Segoe UI"],
      loadSystemFont: async () => undefined,
    },
  };
}

describe("font field", () => {
  it("groups project and built-in fonts; no system fonts where export can't read them", () => {
    renderField(createMemoryPlatform(), "Noto Sans");
    fireEvent.focus(screen.getByLabelText("Шрифт"));
    expect(groups()).toEqual([
      ["Шрифты проекта", ["Cinzel"]],
      ["Встроенные", ["Noto Sans", "Noto Serif", "Noto Sans Mono", "Georgia", "Arial"]],
    ]);
  });

  it("lists system fonts on first use and explains a chosen one", async () => {
    const chosen = renderField(desktopFonts(), "Segoe UI");
    await waitFor(() => expect(groups()[2]).toEqual(["Системные (1)", ["Segoe UI"]]));
    expect(screen.getByText(/Системный шрифт: при экспорте/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Шрифт"), { target: { value: "Cinzel" } });
    expect(chosen).toEqual(["Cinzel"]);
  });

  it("uploads a font from the list and picks its family", async () => {
    const platform = createMemoryPlatform();
    platform.files.pick = async () => [
      { name: "Caveat-Bold.ttf", type: "font/ttf", data: new Uint8Array([0, 1]) },
    ];
    const chosen = renderField(platform, "Noto Sans");
    fireEvent.change(screen.getByLabelText("Шрифт"), { target: { value: UPLOAD_OPTION } });
    await waitFor(() => expect(chosen).toEqual(["Caveat"]));
  });
});
