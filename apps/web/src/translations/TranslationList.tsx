import { useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { ProjectText } from "@ttb/core";
import { useI18n } from "../i18n/useI18n";
import { TranslationRow } from "./TranslationRow";

const ROW_HEIGHT = 64;

interface Props {
  texts: readonly ProjectText[];
  source: string;
  target: string;
  onOpen(text: ProjectText): void;
  onWrite(text: ProjectText, value: string): void;
}

/** Texts as source → translation rows; only the visible rows are rendered. */
export function TranslationList({ texts, source, target, onOpen, onWrite }: Props) {
  const { t } = useI18n();
  const scroller = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line react-hooks/incompatible-library -- the list re-renders on scroll by design
  const virtual = useVirtualizer({
    count: texts.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
    initialRect: { width: 0, height: 600 },
  });
  const items = virtual.getVirtualItems();
  const top = items[0]?.start ?? 0;
  return (
    <div className="tr-scroll" ref={scroller}>
      <div className="tr-head" aria-hidden>
        <span>{t("translations.place")}</span>
        <span>{source.toUpperCase()}</span>
        <span>{target.toUpperCase()}</span>
      </div>
      <div style={{ height: virtual.getTotalSize(), position: "relative" }}>
        <ul className="tr-list" style={{ transform: `translateY(${top}px)` }}>
          {items.map((item) => (
            <TranslationRow
              key={texts[item.index]!.key}
              text={texts[item.index]!}
              source={source}
              target={target}
              onOpen={onOpen}
              onWrite={onWrite}
            />
          ))}
        </ul>
      </div>
    </div>
  );
}
