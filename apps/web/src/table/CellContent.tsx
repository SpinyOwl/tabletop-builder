import { Check, ImageOff } from "lucide-react";
import type { Column } from "@ttb/core";
import { Icon } from "../ui/Icon";
import { useTableAssets } from "./tableAssets";

/** What a cell shows: a tick box, a colour swatch, a picture thumbnail, else its text. */
export function CellContent({ column, text }: { column: Column; text: string }) {
  const assets = useTableAssets();
  if (column.type === "bool") {
    return (
      <span className="tg-tick" data-on={text !== ""}>
        {text && <Icon of={Check} size={12} />}
      </span>
    );
  }
  if (column.type === "color" && text) {
    return (
      <span className="tg-cell-row">
        <span className="tg-swatch" style={{ background: text }} />
        {text}
      </span>
    );
  }
  if (column.type === "image" && text) {
    const asset = assets.find(text);
    const href = asset && assets.href(asset.id);
    return (
      <span className="tg-cell-row" title={asset?.name ?? text}>
        {href ? <img className="tg-thumb" src={href} alt="" /> : <Icon of={ImageOff} size={14} />}
        {asset?.name ?? text}
      </span>
    );
  }
  return text;
}
