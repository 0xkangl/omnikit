import { lazy, Suspense, useSyncExternalStore, type ComponentProps } from "react";

const Viewer = lazy(() => import("@uiw/react-json-view"));
const subscribe = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;

export default function JsonView(props: ComponentProps<typeof Viewer>) {
  const mounted = useSyncExternalStore(subscribe, clientSnapshot, serverSnapshot);
  const placeholder = <div className="h-48 animate-pulse bg-bg-input rounded" />;
  if (!mounted) return placeholder;
  return (
    <Suspense fallback={placeholder}>
      <Viewer {...props} />
    </Suspense>
  );
}
