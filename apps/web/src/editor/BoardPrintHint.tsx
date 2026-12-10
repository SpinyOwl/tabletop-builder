import type { Component } from "@ttb/core";
import { imposeSheets } from "@ttb/export";
import { useMemo } from "react";
import { useStore } from "zustand";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";

/** For a board larger than the paper: how the project's first print profile prints it. */
export function BoardPrintHint({ component }: { component: Component }) {
  const { t } = useI18n();
  const profile = useStore(useProjectStore(), (s) => s.project?.printProfiles[0]);
  const sheets = useMemo(() => {
    if (!profile) return [];
    const size = { width: component.width, height: component.height };
    return imposeSheets([size], { ...profile, tiling: { ...profile.tiling, assembly: false } })
      .sheets;
  }, [profile, component.width, component.height]);
  const first = sheets[0];
  if (!profile || !first || !(first.tile || first.fullPage)) return null;
  const hint = first.fullPage
    ? t("print.boardHintFull", { profile: profile.name })
    : t("print.boardHint", { profile: profile.name, n: sheets.length });
  return <span className="sb-text muted">{hint}</span>;
}
