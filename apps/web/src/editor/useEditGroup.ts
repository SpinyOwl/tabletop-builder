import { useProjectStore } from "../state/context";

/** Groups typing in one field into a single undo step. */
export function useEditGroup() {
  const store = useProjectStore();
  return {
    onFocus: () => store.getState().begin(),
    onBlur: () => store.getState().commit(),
  };
}
