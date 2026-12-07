export const STORAGE_KEYS = {
  savedPasswords: "okrun:sp",
  diff: "okrun:diff",
  markdown: "okrun:md",
  cron: "okrun:cron",
  qrcode: "okrun:qrcode",
  floatingToolbarPosition: "okrun:ftp",
  recentTools: "okrun:recent-tools",
  homeViewMode: "okrun:home-view",
  sshkeyDeployTarget: "okrun:sshkey:deploy",
  httpclientHistory: "okrun:httpclient:history",
  httpclientSessionHistory: "okrun:httpclient:session-history",
  httpclientSavedHistoryPrefix: "okrun:httpclient:saved-history:",
  onboardingClearClipboard: "okrun:onboarding:clear-clipboard",
} as const;

export const COOKIE_KEYS = {
  theme: "okrun:th",
} as const;
