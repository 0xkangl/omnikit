export interface Language {
  code: string;
  label: string;
  shortLabel: string;
}

export const languages: Language[] = [
  { code: "en", label: "English", shortLabel: "EN" },
  { code: "zh-hans", label: "简体中文", shortLabel: "中" },
  { code: "zh-hant", label: "繁體中文", shortLabel: "繁" },
];
