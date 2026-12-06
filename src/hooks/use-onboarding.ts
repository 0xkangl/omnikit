import { useState } from "react";

export function getOnboardingState(storageKey: string): boolean {
  if (typeof window === "undefined") return true;
  try {
    return localStorage.getItem(storageKey) === "true";
  } catch {
    return true;
  }
}

export function useOnboarding(storageKey: string) {
  const [dismissed, setDismissed] = useState(() => getOnboardingState(storageKey));

  const dismiss = () => {
    try {
      localStorage.setItem(storageKey, "true");
    } catch {
      // Dismiss for the current visit when storage is unavailable.
    }
    setDismissed(true);
  };

  return { shouldShow: !dismissed, dismiss };
}
