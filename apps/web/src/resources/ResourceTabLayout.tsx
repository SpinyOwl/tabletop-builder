import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Icon } from "../ui/Icon";

interface Props {
  title: string;
  hint: string;
  count: number;
  children: ReactNode;
}

/** Shared frame of every resource tab: title with count, one-line hint, content. */
export function ResourceTabLayout({ title, hint, count, children }: Props) {
  return (
    <section className="res-tab">
      <header className="res-head">
        <div className="res-title">
          <h1>{title}</h1>
          <span className="res-count">{count}</span>
        </div>
        <p className="muted">{hint}</p>
      </header>
      {children}
    </section>
  );
}

/** Shown in place of an empty list: what goes here and how it is used. */
export function ResourceEmpty({ icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <div className="res-empty">
      <Icon of={icon} size={24} />
      <p>{text}</p>
    </div>
  );
}
