import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import { useI18n } from "../i18n/useI18n";
import { Icon } from "../ui/Icon";
import { useDismiss } from "../ui/useDismiss";
import { useEditor } from "./editorStore";
import {
  INTERACTION_INSERTS,
  STATIC_INSERTS,
  useInsertable,
  type InsertNodes,
  type Insertable,
} from "./insertables";

/** The Layers panel's «+»: the same ready-made elements as the tool bar, in a pop-up list. */
export function InsertMenu({ onInsert }: { onInsert: InsertNodes }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const close = () => setOpen(false);
  useDismiss(root, open, close);
  const insert = useInsertable(onInsert);
  const onFace = useEditor((s) => s.side === "face");
  const label = t("editor.insert");
  const item = (x: Insertable) => (
    <button
      key={x.label}
      type="button"
      role="menuitem"
      className="btn small"
      onClick={() => {
        insert(x);
        close();
      }}
    >
      <Icon of={x.icon} /> {t(x.label)}
    </button>
  );
  return (
    <div ref={root} className="insert compact">
      <button
        type="button"
        className="icon-btn"
        title={label}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon of={Plus} size={14} />
      </button>
      {open && (
        <div className="insert-list" role="menu" aria-label={label}>
          {STATIC_INSERTS.map(item)}
          {onFace && (
            <>
              <div className="menu-sep" role="separator" />
              {INTERACTION_INSERTS.map(item)}
            </>
          )}
        </div>
      )}
    </div>
  );
}
