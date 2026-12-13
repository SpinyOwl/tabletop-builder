import { addAsset, createNode, type Template } from "@ttb/core";
import type { Recipe } from "./preview/editTarget";
import { usePlatform } from "../platform/context";
import { addNodes, getTemplate } from "./commands";
import { useEditor } from "./editorStore";
import { pickImages } from "./images";
import { usePlyEditor } from "./plies/plyStore";

const MAX_IMAGE_MM = 40;
const IMAGE_SHARE = 0.8;

/** Asks for an image file and places it at a point (or centred); `edit` applies the change. */
export function usePlaceImage(template: Template, edit: (recipe: Recipe) => void) {
  const platform = usePlatform();
  return async (at?: { x: number; y: number }) => {
    const { side, select, setTool } = useEditor.getState();
    const [asset] = await pickImages(platform);
    setTool("select");
    if (!asset) return;
    const ratio = asset.px ? asset.px.height / asset.px.width : 1;
    const w = Math.min(template.width * IMAGE_SHARE, MAX_IMAGE_MM);
    const h = w * ratio;
    const node = createNode({
      type: "image",
      name: asset.name.replace(/\.[^.]+$/, ""),
      asset: asset.id,
      w,
      h,
      transform: {
        x: at?.x ?? (template.width - w) / 2,
        y: at?.y ?? (template.height - h) / 2,
        rotate: 0,
        scaleX: 1,
        scaleY: 1,
      },
    });
    edit((d) => {
      addAsset(d, asset);
      addNodes(
        getTemplate(d, template.id)!,
        side,
        [node],
        undefined,
        usePlyEditor.getState().active,
      );
    });
    select([node.id]);
  };
}
