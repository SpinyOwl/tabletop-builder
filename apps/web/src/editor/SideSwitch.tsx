import type { Component } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { useProjectStore } from "../state/context";
import { ensureSide, getComponent } from "./commands";
import { useEditor, type Side } from "./editorStore";

const SIDES: Side[] = ["face", "back"];

/** Face and back of the component; the back is added on first switch. */
export function SideSwitch({ component }: { component: Component }) {
  const store = useProjectStore();
  const { t } = useI18n();
  const side = useEditor((s) => s.side);
  const setSide = useEditor((s) => s.setSide);
  const choose = (s: Side) => {
    if (s === "back" && !component.back) {
      store.getState().update((d) => void ensureSide(getComponent(d, component.id)!, "back"));
    }
    setSide(s);
  };
  return (
    <div className="seg" role="group" aria-label={t("editor.side")}>
      {SIDES.map((s) => (
        <button key={s} type="button" aria-pressed={side === s} onClick={() => choose(s)}>
          {t(`side.${s}`)}
        </button>
      ))}
    </div>
  );
}
