import type { LucideIcon } from "lucide-react";
import type { useTranslations } from "use-intl";
import {
  FileJson,
  FileCode,
  FileBraces,
  ShieldCheck,
  Percent,
  FingerprintPattern,
  QrCode,
  GitCompare,
  FolderGit2,
  Hash,
  KeyRound,
  Lock,
  Timer,
  FileText,
  FileCheck,
  Type,
  Code,
  Globe,
  Binary,
  FileSpreadsheet,
  Terminal,
} from "lucide-react";

export interface ToolCard {
  key: string;
  path: string;
  title: string;
  description: string;
  icon: LucideIcon;
  searchTerms: string;
}

export interface ToolEntry {
  key: string;
  path: string;
  icon: LucideIcon;
  spec: string;
  fileBased?: boolean;
  sameAs?: string[];
  references?: string[];
}

export type ToolCategory = "text" | "encoding" | "security" | "generators" | "reference";

export interface CategoryGroup {
  key: ToolCategory;
  tools: string[];
}

export const TOOL_CATEGORIES: CategoryGroup[] = [
  {
    key: "text",
    tools: ["json", "diff", "folder-diff", "markdown"],
  },
  {
    key: "encoding",
    tools: ["base64", "urlencoder", "csv", "numbase", "yaml"],
  },
  {
    key: "security",
    tools: ["jwt", "hashing", "password", "sshkey", "cipher", "checksum"],
  },
  { key: "generators", tools: ["uuid", "unixtime", "qrcode"] },
  {
    key: "reference",
    tools: ["httpstatus", "ascii", "htmlcode"],
  },
];

export const QUICK_ACCESS_DEFAULT: string[] = ["json", "base64", "jwt", "diff", "hashing", "uuid"];

export const TOOL_RELATIONS: Record<string, string[]> = {
  json: ["csv", "yaml", "diff"],
  base64: ["urlencoder", "hashing", "cipher"],
  jwt: ["hashing", "password", "sshkey", "unixtime"],
  uuid: ["password", "qrcode", "unixtime"],
  hashing: ["checksum", "cipher", "base64", "jwt", "folder-diff"],
  urlencoder: ["base64", "numbase", "httpstatus", "qrcode"],
  unixtime: ["uuid", "jwt"],
  diff: ["json", "folder-diff", "markdown"],
  "folder-diff": ["diff", "checksum", "hashing"],
  password: ["jwt", "sshkey", "uuid"],
  sshkey: ["password", "jwt"],
  markdown: ["diff", "htmlcode"],
  qrcode: ["uuid", "urlencoder"],
  csv: ["json", "yaml"],
  cipher: ["hashing", "base64", "checksum"],
  numbase: ["ascii", "urlencoder"],
  checksum: ["hashing", "cipher", "folder-diff"],
  httpstatus: ["urlencoder", "htmlcode", "ascii"],
  yaml: ["json", "csv"],
  htmlcode: ["ascii", "httpstatus", "markdown"],
  ascii: ["htmlcode", "numbase", "httpstatus"],
};

export const TOOLS: ToolEntry[] = [
  {
    key: "json",
    path: "/json",
    icon: FileJson,
    spec: "RFC 8259 / JSON5",
    references: ["https://www.json.org", "https://datatracker.ietf.org/doc/html/rfc8259"],
  },
  {
    key: "base64",
    path: "/base64",
    icon: FileCode,
    spec: "RFC 4648",
    references: ["https://datatracker.ietf.org/doc/html/rfc4648"],
  },
  {
    key: "jwt",
    path: "/jwt",
    icon: ShieldCheck,
    spec: "RFC 7519",
    references: [
      "https://datatracker.ietf.org/doc/html/rfc7519",
      "https://en.wikipedia.org/wiki/JSON_Web_Token",
    ],
  },
  {
    key: "uuid",
    path: "/uuid",
    icon: FingerprintPattern,
    spec: "RFC 9562",
    references: [
      "https://datatracker.ietf.org/doc/html/rfc4122",
      "https://datatracker.ietf.org/doc/html/rfc9562",
    ],
  },
  {
    key: "hashing",
    path: "/hashing",
    icon: Hash,
    spec: "SHA-2 / SHA-3 / HMAC",
    references: ["https://en.wikipedia.org/wiki/Cryptographic_hash_function"],
  },
  {
    key: "urlencoder",
    path: "/urlencoder",
    icon: Percent,
    spec: "RFC 3986",
    references: ["https://developer.mozilla.org/en-US/docs/Glossary/percent-encoding"],
  },
  {
    key: "unixtime",
    path: "/unixtime",
    icon: Timer,
    spec: "POSIX Epoch",
    references: ["https://en.wikipedia.org/wiki/Unix_time"],
  },
  {
    key: "diff",
    path: "/diff",
    icon: GitCompare,
    spec: "Myers Diff",
    references: ["https://en.wikipedia.org/wiki/Diff_utility"],
  },
  {
    key: "folder-diff",
    path: "/folder-diff",
    icon: FolderGit2,
    spec: "SHA-256 Tree",
    fileBased: true,
    references: ["https://en.wikipedia.org/wiki/File_comparison"],
  },
  {
    key: "password",
    path: "/password",
    icon: KeyRound,
    spec: "Web Crypto CSPRNG",
    references: ["https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html"],
  },
  {
    key: "sshkey",
    path: "/sshkey",
    icon: Terminal,
    spec: "OpenSSH / RFC 4251",
    references: ["https://datatracker.ietf.org/doc/html/rfc4251"],
  },
  {
    key: "markdown",
    path: "/markdown",
    icon: FileText,
    spec: "GFM / Mermaid",
    references: ["https://commonmark.org/"],
  },
  {
    key: "qrcode",
    path: "/qrcode",
    icon: QrCode,
    spec: "ISO/IEC 18004",
    references: [
      "https://en.wikipedia.org/wiki/QR_code",
      "https://www.iso.org/standard/62021.html",
    ],
  },
  {
    key: "csv",
    path: "/csv",
    icon: FileSpreadsheet,
    spec: "RFC 4180",
    references: ["https://datatracker.ietf.org/doc/html/rfc4180"],
  },
  {
    key: "cipher",
    path: "/cipher",
    icon: Lock,
    spec: "AES / 3DES / RC4",
    references: ["https://en.wikipedia.org/wiki/Encryption"],
  },
  { key: "numbase", path: "/numbase", icon: Binary, spec: "Base 2 / 8 / 10 / 16" },
  {
    key: "checksum",
    path: "/checksum",
    icon: FileCheck,
    spec: "Streaming File API",
    fileBased: true,
    references: ["https://en.wikipedia.org/wiki/Checksum"],
  },
  {
    key: "httpstatus",
    path: "/httpstatus",
    icon: Globe,
    spec: "RFC 9110 / IANA",
    references: ["https://developer.mozilla.org/en-US/docs/Web/HTTP/Status"],
  },
  {
    key: "yaml",
    path: "/yaml",
    icon: FileBraces,
    spec: "YAML 1.2",
    references: ["https://yaml.org/spec/"],
  },
  { key: "htmlcode", path: "/htmlcode", icon: Code, spec: "HTML5 Entities" },
  {
    key: "ascii",
    path: "/ascii",
    icon: Type,
    spec: "7-bit 0x00–0x7F",
    references: ["https://en.wikipedia.org/wiki/ASCII"],
  },
];

export const TOOL_PATHS = new Set(TOOLS.map((t) => t.path));

export function getToolCards(t: ReturnType<typeof useTranslations>): ToolCard[] {
  return TOOLS.map((tool) => ({
    key: tool.key,
    path: tool.path,
    title: t(`${tool.key}.shortTitle`),
    description: t(`${tool.key}.description`),
    icon: tool.icon,
    searchTerms: t.has(`${tool.key}.searchTerms`) ? t(`${tool.key}.searchTerms`) : "",
  }));
}

export function getToolCardMap(t: ReturnType<typeof useTranslations>): Map<string, ToolCard> {
  const cards = getToolCards(t);
  return new Map(cards.map((card) => [card.path, card]));
}

const TOOL_KEY_TO_PATH = new Map(TOOLS.map((t) => [t.key, t.path]));

export function getToolCardsByKeys(keys: string[], cardMap: Map<string, ToolCard>): ToolCard[] {
  return keys
    .map((key) => {
      const path = TOOL_KEY_TO_PATH.get(key) ?? `/${key}`;
      return cardMap.get(path);
    })
    .filter((card): card is ToolCard => card !== undefined);
}
