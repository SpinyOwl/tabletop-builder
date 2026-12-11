import { useCallback, useState, type KeyboardEvent } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { ChevronLeft, ChevronRight, Minus, Plus, RotateCcw } from "lucide-react";
import type { Joint, Project } from "@ttb/core";
import { useRenderContext } from "../editor/useRenderContext";
import { useI18n } from "../i18n/useI18n";
import { useKeymap } from "../keymap/keymapStore";
import { pressedAction } from "../keymap/useHotkeys";
import { useOpenProject } from "../state/useOpenProject";
import { Icon } from "../ui/Icon";
import { PlayCard } from "./PlayCard";
import {
  loadPlayValues,
  playKey,
  savePlayValues,
  startPlayValues,
  stepJoint,
  type PlayValues,
} from "./playState";
import { usePlayCard, type PlayCard as Played } from "./usePlayCard";

/** Play: a card with its moving parts, as on the table. State is kept per card. */
export function PlayPage() {
  const { projectId = "", componentId = "" } = useParams();
  const { project, missing } = useOpenProject(projectId);
  const { t } = useI18n();
  if (missing) return <div className="page">{t("project.notFound")}</div>;
  if (!project) return <div className="page muted">{t("common.loading")}</div>;
  return <PlayView project={project} componentId={componentId} />;
}

function PlayView({ project, componentId }: { project: Project; componentId: string }) {
  const { t } = useI18n();
  const [search] = useSearchParams();
  const base = useRenderContext(project, "g");
  const played = usePlayCard(project, componentId, search.get("row"), base);
  if (!played) return <div className="page">{t("play.notFound")}</div>;
  // A new card (or row) starts from its own saved state.
  const key = playKey(project.id, played.component.id, played.card?.row.id);
  return <PlayTable key={key} project={project} played={played} />;
}

/** Values of the played card, loaded from and saved to localStorage. */
function usePlayValues(projectId: string, played: Played) {
  const { component, card, scope } = played;
  const key = playKey(projectId, component.id, card?.row.id);
  const start = useCallback(
    () => startPlayValues(component.joints, scope),
    [component.joints, scope],
  );
  const [values, setValues] = useState<PlayValues>(() =>
    loadPlayValues(localStorage, key, component.joints, start()),
  );
  const set = (id: string, value: number) => {
    const next = { ...values, [id]: value };
    setValues(next);
    savePlayValues(localStorage, key, next);
  };
  const reset = () => {
    setValues(start());
    savePlayValues(localStorage, key, undefined);
  };
  return { values, set, reset };
}

function PlayTable({ project, played }: { project: Project; played: Played }) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const { component, ctx, title, rows, card } = played;
  const { values, set, reset } = usePlayValues(project.id, played);
  const [activeId, setActiveId] = useState<string>();
  const active = component.joints.find((j) => j.id === activeId) ?? component.joints[0];
  const at = card ? rows.indexOf(card.row.id) : -1;
  const goTo = (i: number) => {
    const row = rows[(i + rows.length) % rows.length];
    if (row) void navigate(`?row=${row}`, { replace: true });
  };
  const step = (joint: Joint | undefined, delta: number) => {
    if (joint) set(joint.id, stepJoint(joint, values[joint.id] ?? 0, delta));
  };
  const keys = (e: KeyboardEvent) => {
    const ids = ["play.increase", "play.decrease"] as const;
    const action = pressedAction(e.nativeEvent, ids, useKeymap.getState().overrides);
    if (!action) return;
    e.preventDefault();
    step(active, action === "play.increase" ? 1 : -1);
  };

  return (
    <div className="play" tabIndex={0} onKeyDown={keys} aria-label={t("play.title")}>
      <header className="play-head">
        {rows.length > 1 && (
          <button
            type="button"
            className="icon-btn"
            title={t("play.prev")}
            onClick={() => goTo(at - 1)}
          >
            <Icon of={ChevronLeft} />
          </button>
        )}
        <h1 className="play-title">{title}</h1>
        {rows.length > 1 && (
          <button
            type="button"
            className="icon-btn"
            title={t("play.next")}
            onClick={() => goTo(at + 1)}
          >
            <Icon of={ChevronRight} />
          </button>
        )}
        <button type="button" className="btn small" onClick={reset}>
          <Icon of={RotateCcw} size={14} /> {t("play.reset")}
        </button>
      </header>
      <div className="play-body">
        <PlayCard
          component={component}
          ctx={ctx}
          values={values}
          onChange={set}
          active={active}
          onActive={(j) => setActiveId(j.id)}
        />
        <aside className="play-values" aria-label={t("play.values")}>
          {component.joints.length === 0 && <p className="muted">{t("play.noParts")}</p>}
          {component.joints.map((joint) => {
            const part = component.parts.find((p) => p.id === joint.part);
            const value = Math.round((values[joint.id] ?? 0) * 100) / 100;
            return (
              <div
                key={joint.id}
                className={joint === active ? "play-value active" : "play-value"}
                onClick={() => setActiveId(joint.id)}
              >
                <span className="play-part">{part?.name ?? joint.id}</span>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={t("play.less")}
                  onClick={() => step(joint, -1)}
                >
                  <Icon of={Minus} size={14} />
                </button>
                <output aria-label={part?.name}>{value}</output>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={t("play.more")}
                  onClick={() => step(joint, 1)}
                >
                  <Icon of={Plus} size={14} />
                </button>
              </div>
            );
          })}
          <p className="muted small">{t("play.hint")}</p>
        </aside>
      </div>
    </div>
  );
}
