import { useEffect } from "react";
import { useNavigate } from "react-router";
import { Play } from "lucide-react";
import type { Component } from "@ttb/core";
import { useI18n } from "../../i18n/useI18n";
import { playPath } from "../../play/playState";
import { Icon } from "../../ui/Icon";

interface Props {
  projectId: string;
  component: Component;
  /** Row of the card the editor previews, so Play opens that card. */
  rowId?: string | undefined;
}

/** «Играть» for a component with moving parts; F5 does the same. */
export function PlayButton({ projectId, component, rowId }: Props) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const playable = component.joints.length > 0;
  const path = playPath(projectId, component.id, rowId);
  useEffect(() => {
    if (!playable) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "F5" || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      void navigate(path);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playable, path, navigate]);
  if (!playable) return null;
  return (
    <button
      type="button"
      className="btn small"
      title={t("play.openHint")}
      aria-label={t("play.open")}
      onClick={() => void navigate(path)}
    >
      <Icon of={Play} size={14} /> <span className="tb-label">{t("play.open")}</span>
    </button>
  );
}
