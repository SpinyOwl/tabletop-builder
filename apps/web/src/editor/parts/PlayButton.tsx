import { useNavigate } from "react-router";
import { Play } from "lucide-react";
import type { Component } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { useHotkeyHint } from "../../keymap/useHotkeyLabel";
import { useHotkeys } from "../../keymap/useHotkeys";
import { playPath } from "../../play/playState";
import { Icon } from "../../ui/Icon";

interface Props {
  projectId: string;
  component: Component;
  /** Row of the card the editor previews, so Play opens that card. */
  rowId?: string | undefined;
}

/** «Играть» for a component with moving parts; F5 (or the chosen key) does the same. */
export function PlayButton({ projectId, component, rowId }: Props) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const playable = component.joints.length > 0;
  const path = playPath(projectId, component.id, rowId);
  const hint = useHotkeyHint(t("play.openHint"), "editor.play");
  useHotkeys({ "editor.play": () => void navigate(path) }, { enabled: playable });
  if (!playable) return null;
  return (
    <button
      type="button"
      className="btn small"
      title={hint}
      aria-label={t("play.open")}
      onClick={() => void navigate(path)}
      data-tour="play"
    >
      <Icon of={Play} size={14} /> <span className="tb-label">{t("play.open")}</span>
    </button>
  );
}
