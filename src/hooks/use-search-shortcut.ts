import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const shortcut = () =>
  /Mac|iPhone|iPad|iPod/.test(navigator.platform) ? "⌘ K" : "Ctrl K";

export function useSearchShortcut(): string {
  return useSyncExternalStore(subscribe, shortcut, () => "");
}
