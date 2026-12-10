import { createNode, type Component } from "@ttb/core";
import type { Recipe } from "./preview/editTarget";
import { usePlatform } from "../platform/context";
import { addNodes, getComponent } from "./commands";
import { useEditor } from "./editorStore";
import { pickImages } from "./images";

const MAX_IMAGE_MM = 40;
const IMAGE_SHARE = 0.8;

/** Asks for an image file and places it at a point (or centred); `edit` applies the change. */
export function usePlaceImage(component: Component, edit: (recipe: Recipe) => void) {
  const platform = usePlatform();
  return async (at?: { x: number; y: number }) => {
    const { side, select, setTool } = useEditor.getState();
    const [asset] = await pickImages(platform);
    setTool("select");
    if (!asset) return;
    const ratio = asset.px ? asset.px.height / asset.px.width : 1;
    const w = Math.min(component.width * IMAGE_SHARE, MAX_IMAGE_MM);
    const h = w * ratio;
    const node = createNode({
      type: "image",
      name: asset.name.replace(/\.[^.]+$/, ""),
      asset: asset.id,
      w,
      h,
      transform: {
        x: at?.x ?? (component.width - w) / 2,
        y: at?.y ?? (component.height - h) / 2,
        rotate: 0,
        scaleX: 1,
        scaleY: 1,
      },
    });
    edit((d) => {
      if (!d.assets.some((a) => a.id === asset.id)) d.assets.push(asset);
      addNodes(getComponent(d, component.id)!, side, [node]);
    });
    select([node.id]);
  };
}
