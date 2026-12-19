import type { LucideIcon } from "lucide-react";
import type { useTranslations } from "use-intl";
import {
  Database,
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
  sample: string;
  icon: LucideIcon;
  searchTerms: string;
}

export interface ToolEntry {
  key: string;
  path: string;
  icon: LucideIcon;
  spec: string;
  sample: string;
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
    tools: ["password", "jwt", "hashing", "sshkey", "cipher", "checksum"],
  },
  { key: "generators", tools: ["uuid", "unixtime", "qrcode", "connection-string"] },
  {
    key: "reference",
    tools: ["httpstatus", "ascii", "htmlcode"],
  },
];

export const QUICK_ACCESS_DEFAULT: string[] = [
  "json",
  "base64",
  "password",
  "jwt",
  "diff",
  "uuid",
];

export const TOOL_RELATIONS: Record<string, string[]> = {
  "connection-string": ["urlencoder", "password", "jwt"],
  json: ["csv", "yaml", "diff"],
  base64: ["urlencoder", "hashing", "cipher"],
  jwt: ["hashing", "password", "sshkey", "unixtime", "connection-string"],
  uuid: ["password", "qrcode", "unixtime"],
  hashing: ["checksum", "cipher", "base64", "jwt", "folder-diff"],
  urlencoder: ["base64", "numbase", "httpstatus", "qrcode", "connection-string"],
  unixtime: ["uuid", "jwt"],
  diff: ["json", "folder-diff", "markdown"],
  "folder-diff": ["diff", "checksum", "hashing"],
  password: ["jwt", "sshkey", "uuid", "connection-string"],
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
    sample: '{"id":7}',
    references: ["https://www.json.org", "https://datatracker.ietf.org/doc/html/rfc8259"],
  },
  {
    key: "base64",
    path: "/base64",
    icon: FileCode,
    spec: "RFC 4648",
    sample: "hi → aGk=",
    references: ["https://datatracker.ietf.org/doc/html/rfc4648"],
  },
  {
    key: "password",
    path: "/password",
    icon: KeyRound,
    spec: "Web Crypto CSPRNG",
    sample: "••••••••••",
    references: ["https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html"],
  },
  {
    key: "jwt",
    path: "/jwt",
    icon: ShieldCheck,
    spec: "RFC 7519",
    sample: "eyJ… . … . …",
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
    sample: "019…-7…",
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
    sample: "SHA-256",
    references: ["https://en.wikipedia.org/wiki/Cryptographic_hash_function"],
  },
  {
    key: "urlencoder",
    path: "/urlencoder",
    icon: Percent,
    spec: "RFC 3986",
    sample: "/ → %2F",
    references: ["https://developer.mozilla.org/en-US/docs/Glossary/percent-encoding"],
  },
  {
    key: "unixtime",
    path: "/unixtime",
    icon: Timer,
    spec: "POSIX Epoch",
    sample: "1704067200",
    references: ["https://en.wikipedia.org/wiki/Unix_time"],
  },
  {
    key: "diff",
    path: "/diff",
    icon: GitCompare,
    spec: "Myers Diff",
    sample: "− old  + new",
    references: ["https://en.wikipedia.org/wiki/Diff_utility"],
  },
  {
    key: "folder-diff",
    path: "/folder-diff",
    icon: FolderGit2,
    spec: "SHA-256 Tree",
    sample: "src/ ↔ dist/",
    fileBased: true,
    references: ["https://en.wikipedia.org/wiki/File_comparison"],
  },
  {
    key: "sshkey",
    path: "/sshkey",
    icon: Terminal,
    spec: "OpenSSH / RFC 4251",
    sample: "ssh-ed25519",
    references: ["https://datatracker.ietf.org/doc/html/rfc4251"],
  },
  {
    key: "markdown",
    path: "/markdown",
    icon: FileText,
    spec: "GFM / Mermaid",
    sample: "## Heading",
    references: ["https://commonmark.org/"],
  },
  {
    key: "qrcode",
    path: "/qrcode",
    icon: QrCode,
    spec: "ISO/IEC 18004",
    sample: "SVG · PNG",
    references: [
      "https://en.wikipedia.org/wiki/QR_code",
      "https://www.iso.org/standard/62021.html",
    ],
  },
  {
    key: "connection-string",
    path: "/connection-string",
    icon: Database,
    spec: "URI / JDBC",
    sample: "postgresql://",
    references: [
      "https://www.postgresql.org/docs/18/libpq-connect.html",
      "https://dev.mysql.com/doc/connector-j/en/connector-j-reference-jdbc-url-format.html",
      "https://mariadb.com/docs/connectors/mariadb-connector-j/using-tls-ssl-with-mariadb-java-connector",
      "https://www.mongodb.com/docs/manual/reference/connection-string-formats/",
      "https://redis.io/docs/latest/manual/cli/",
      "https://learn.microsoft.com/en-us/sql/connect/jdbc/building-the-connection-url",
      "https://clickhouse.com/docs/integrations/language-clients/java/jdbc",
    ],
  },
  {
    key: "csv",
    path: "/csv",
    icon: FileSpreadsheet,
    spec: "RFC 4180",
    sample: "id,name",
    references: ["https://datatracker.ietf.org/doc/html/rfc4180"],
  },
  {
    key: "cipher",
    path: "/cipher",
    icon: Lock,
    spec: "AES / 3DES / RC4",
    sample: "AES",
    references: ["https://en.wikipedia.org/wiki/Encryption"],
  },
  {
    key: "numbase",
    path: "/numbase",
    icon: Binary,
    spec: "Base 2 / 8 / 10 / 16",
    sample: "255 → FF",
  },
  {
    key: "checksum",
    path: "/checksum",
    icon: FileCheck,
    spec: "Streaming File API",
    sample: "SHA-512",
    fileBased: true,
    references: ["https://en.wikipedia.org/wiki/Checksum"],
  },
  {
    key: "httpstatus",
    path: "/httpstatus",
    icon: Globe,
    spec: "RFC 9110 / IANA",
    sample: "204 No Content",
    references: ["https://developer.mozilla.org/en-US/docs/Web/HTTP/Status"],
  },
  {
    key: "yaml",
    path: "/yaml",
    icon: FileBraces,
    spec: "YAML 1.2",
    sample: "id: 7",
    references: ["https://yaml.org/spec/"],
  },
  {
    key: "htmlcode",
    path: "/htmlcode",
    icon: Code,
    spec: "HTML5 Entities",
    sample: "&amp; → &",
  },
  {
    key: "ascii",
    path: "/ascii",
    icon: Type,
    spec: "7-bit 0x00–0x7F",
    sample: "65 → A",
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
    sample: tool.sample,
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
