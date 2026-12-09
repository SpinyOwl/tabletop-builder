import { ChevronDown, ChevronRight, type LucideIcon } from "lucide-react";

/** One size and stroke for every UI icon; decorative, so hidden from screen readers. */
export function Icon({ of: Glyph, size = 16 }: { of: LucideIcon; size?: number }) {
  return (
    <Glyph
      className="icon"
      size={size}
      strokeWidth={1.75}
      style={{ flex: "none", verticalAlign: "middle" }}
      aria-hidden
    />
  );
}

/** Expand/collapse chevron of a tree row; empty space for a leaf keeps labels aligned. */
export function Twisty({ open, onToggle }: { open?: boolean | undefined; onToggle(): void }) {
  return (
    <span
      className="tree-twisty"
      aria-hidden
      onClick={(e) => {
        e.stopPropagation();
        if (open !== undefined) onToggle();
      }}
    >
      {open !== undefined && <Icon of={open ? ChevronDown : ChevronRight} size={14} />}
    </span>
  );
}
