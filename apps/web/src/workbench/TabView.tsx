import type { ReactNode } from "react";

/**
 * A tab with a 40 px tool bar on top and its content below, the same frame
 * every editor tab has. `scroll` lets page-like content scroll under the bar.
 */
export function TabView({
  label,
  tools,
  end,
  scroll = false,
  tour,
  children,
}: {
  label: string;
  tools?: ReactNode;
  /** Pushed to the bar's right end. */
  end?: ReactNode;
  scroll?: boolean;
  /** Where the screen tour points at the bar. */
  tour?: string;
  children: ReactNode;
}) {
  return (
    <div className="tab-view">
      <div className="etool" role="toolbar" aria-label={label} data-tour={tour}>
        {tools}
        <span className="grow" />
        {end}
      </div>
      <div className={scroll ? "tab-body scroll" : "tab-body"}>{children}</div>
    </div>
  );
}
