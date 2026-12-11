import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Icon } from "../ui/Icon";
import { TabView } from "../workbench/TabView";

interface Props {
  title: string;
  hint: string;
  count: number;
  /** The tab's tool bar: how to add an entry. */
  tools: ReactNode;
  children: ReactNode;
}

/** Shared frame of every resource tab: tool bar, title with count, one-line hint, content. */
export function ResourceTabLayout({ title, hint, count, tools, children }: Props) {
  return (
    <TabView label={title} tools={tools} scroll tour="page-tools">
      <div className="page">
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
      </div>
    </TabView>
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
