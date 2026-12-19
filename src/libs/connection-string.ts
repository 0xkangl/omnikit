export const engines = {
  postgresql: {
    name: "PostgreSQL",
    port: "5432",
    modes: [
      "",
      "disable",
      "allow",
      "prefer",
      "require",
      "verify-ca",
      "verify-full",
    ],
  },
  mysql: {
    name: "MySQL",
    port: "3306",
    modes: [
      "",
      "DISABLED",
      "PREFERRED",
      "REQUIRED",
      "VERIFY_CA",
      "VERIFY_IDENTITY",
    ],
  },
  mariadb: {
    name: "MariaDB",
    port: "3306",
    modes: ["", "disable", "trust", "verify-ca", "verify-full"],
  },
  mongodb: { name: "MongoDB", port: "27017", modes: ["", "true", "false"] },
  redis: { name: "Redis", port: "6379", modes: ["false", "true"] },
  sqlserver: {
    name: "SQL Server",
    port: "1433",
    modes: ["", "true", "false", "strict"],
  },
  clickhouse: { name: "ClickHouse", port: "8123", modes: ["false", "true"] },
};

export type Engine = keyof typeof engines;
type Format = "URI" | "JDBC";
type Parameter = { key: string; value: string };
export interface Connection {
  engine: Engine;
  host: string;
  port: string;
  database: string;
  username: string;
  password: string;
  tls: string;
  params: Parameter[];
  srv?: boolean;
}

export interface ConnectionOutput {
  label: Format;
  value: string;
  redacted: string;
}

export function defaultPort(engine: Engine, tls: string): string {
  return engine === "clickhouse" && tls === "true"
    ? "8443"
    : engines[engine].port;
}

export function formats(engine: Engine): Format[] {
  if (engine === "sqlserver") return ["JDBC"];
  if (engine === "mongodb" || engine === "redis") return ["URI"];
  return ["URI", "JDBC"];
}

function validateHost(host: string, srv?: boolean): void {
  if (!srv && host.includes(":")) {
    const address = host.startsWith("[") ? host : `[${host}]`;
    if (/^\[[\da-f:.]+\]$/i.test(address) && URL.canParse(`http://${address}`))
      return;
  }
  if (
    !host ||
    host.length > 253 ||
    host.split(".").some((part) => !/^(?!-)[\w-]{1,63}(?<!-)$/.test(part)) ||
    (srv && (!host.includes(".") || /^[\d.]+$/.test(host)))
  )
    throw new Error("host");
  if (
    /^[\d.]+$/.test(host) &&
    (host.split(".").length !== 4 ||
      !host.split(".").every((part) => Number(part) <= 255))
  )
    throw new Error("host");
}

const reserved = new Set([
  "host",
  "hostname",
  "servername",
  "port",
  "portnumber",
  "db",
  "database",
  "databasename",
  "dbname",
  "user",
  "username",
  "uid",
  "password",
  "pwd",
  "ssl",
  "tls",
  "sslmode",
  "ssl-mode",
  "usessl",
  "requiressl",
  "encrypt",
]);

function validate(input: Connection): Parameter[] {
  const { engine, host, port, srv, database, username, password, tls } = input;
  validateHost(host, srv);
  if (
    srv
      ? engine !== "mongodb" || port !== ""
      : !/^\d{1,5}$/.test(port) || +port < 1 || +port > 65535
  )
    throw new Error("port");
  if (!engines[engine].modes.includes(tls)) throw new Error("tls");
  if (engine === "redis" && !/^\d*$/.test(database)) throw new Error("index");
  if (engine === "mongodb" && password && !username)
    throw new Error("username");
  const params = input.params.filter(({ key, value }) => key || value);
  const keys = new Set<string>();
  for (const { key } of params) {
    const name = key.toLowerCase();
    if (
      !/^[a-z0-9_.-]+$/i.test(key) ||
      reserved.has(name) ||
      (keys.has(name) &&
        !(engine === "mongodb" && name === "readpreferencetags"))
    )
      throw new Error("parameter");
    keys.add(name);
  }
  if (
    [username, password, database, ...params.map((p) => p.value)].some(
      (value) => /[\0\r\n]/.test(value),
    )
  )
    throw new Error("character");
  return params;
}

function encode(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (char) => "%" + char.charCodeAt(0).toString(16).toUpperCase(),
  );
}

// JDBC 8.4+ 在大括号内用两个右括号表示一个字面右括号。
function sqlProperty(value: string): string {
  return /[;{}=\s"']/.test(value)
    ? "{" + value.replaceAll("}", "}}") + "}"
    : value;
}

export function escapeValue(
  engine: Engine,
  format: Format,
  value: string,
): string | null {
  if (engine === "sqlserver") return sqlProperty(value);
  if (
    engine === "clickhouse" &&
    format === "JDBC" &&
    (!value.trim() || value === "=")
  )
    return null;
  // MariaDB Connector/J 按 & 拆分后原样读取属性，百分号编码会改变凭据。
  if (engine === "mariadb" && format === "JDBC")
    return value.includes("&") ? null : value;
  return encode(value);
}

function tlsProperty(engine: Engine, jdbc: boolean): string {
  switch (engine) {
    case "postgresql":
      return "sslmode";
    case "mysql":
      return jdbc ? "sslMode" : "ssl-mode";
    case "mariadb":
      return jdbc ? "sslMode" : "ssl";
    case "mongodb":
      return "tls";
    case "sqlserver":
      return "encrypt";
    default:
      return "";
  }
}

function scheme({ engine, tls, srv }: Connection, jdbc: boolean): string {
  if (engine === "redis") return tls === "true" ? "rediss" : "redis";
  if (engine === "clickhouse")
    return (
      (jdbc ? "jdbc:clickhouse:" : "") + (tls === "true" ? "https" : "http")
    );
  if (srv) return "mongodb+srv";
  return (jdbc ? "jdbc:" : "") + engine;
}

function formatConnection(input: Connection, format: Format): string | null {
  const { engine, host, port, database, username, password, tls, params } =
    input;
  const jdbc = format === "JDBC";
  const address =
    host.includes(":") && !host.startsWith("[") ? `[${host}]` : host;
  const sqlIPv6 = engine === "sqlserver" && address.startsWith("[");
  const endpoint = sqlIPv6 ? "" : address + (port ? ":" + port : "");
  const properties: Parameter[] = [];
  const sql = engine === "sqlserver";
  const http = engine === "clickhouse" && !jdbc;
  const raw = engine === "mariadb" && jdbc;
  if (raw && database.includes("?")) return null;
  if (
    !jdbc &&
    engine === "mariadb" &&
    tls &&
    !["disable", "verify-full"].includes(tls)
  )
    return null;
  let auth = "";
  if (sqlIPv6) {
    properties.push(
      { key: "serverName", value: address.slice(1, -1) },
      { key: "portNumber", value: port },
    );
  }
  if (database && (sql || http))
    properties.push({
      key: sql ? "databaseName" : "database",
      value: database,
    });
  if (jdbc) {
    if (username) properties.push({ key: "user", value: username });
    if (password) properties.push({ key: "password", value: password });
  } else if (username || password) {
    auth = encode(username) + (password ? ":" + encode(password) : "") + "@";
  }
  const key = tlsProperty(engine, jdbc);
  if (key && tls)
    properties.push({
      key,
      value: key === "ssl" ? String(tls === "verify-full") : tls,
    });
  properties.push(...params);
  const prefix = scheme(input, jdbc) + "://" + auth + endpoint;
  const pairs: string[] = [];
  for (const property of properties) {
    const escaped = escapeValue(engine, format, property.value);
    if (escaped === null) return null;
    pairs.push(property.key + "=" + escaped);
  }
  if (sql) return prefix + (pairs.length ? ";" + pairs.join(";") : "");
  const path = http ? "" : raw ? database : encode(database);
  return prefix + "/" + path + (pairs.length ? "?" + pairs.join("&") : "");
}

export function buildConnections(input: Connection): ConnectionOutput[] {
  const params = validate(input);
  const masked = {
    ...input,
    password: input.password ? "REDACTED" : "",
    params: params.map(({ key }) => ({ key, value: "REDACTED" })),
  };
  const outputs: ConnectionOutput[] = [];
  for (const label of formats(input.engine)) {
    const value = formatConnection({ ...input, params }, label);
    const redacted = formatConnection(masked, label);
    if (value && redacted) outputs.push({ label, value, redacted });
  }
  if (!outputs.length) throw new Error("maria");
  return outputs;
}

function splitFirst(text: string, delimiter: string): [string, string] {
  const i = text.indexOf(delimiter);
  return i < 0 ? [text, ""] : [text.slice(0, i), text.slice(i + 1)];
}

function readProperties(text: string): Parameter[] {
  const result: Parameter[] = [];
  let i = 0;
  while (i < text.length) {
    const eq = text.indexOf("=", i);
    if (eq < 0) throw new Error("syntax");
    const key = text.slice(i, eq).trim();
    i = eq + 1;
    while (text[i] === " ") i++;
    let value = "";
    if (text[i] === "{") {
      i++;
      while (i < text.length) {
        if (text[i] === "}") {
          if (text[i + 1] !== "}") break;
          i++;
        }
        value += text[i++];
      }
      if (text[i++] !== "}") throw new Error("syntax");
      while (text[i] === " ") i++;
      if (i < text.length && text[i] !== ";") throw new Error("syntax");
    } else {
      const end = text.indexOf(";", i);
      value = text.slice(i, end < 0 ? undefined : end).trim();
      i = end < 0 ? text.length : end;
    }
    result.push({ key, value });
    i++;
  }
  return result;
}

function readOptions(
  input: Connection,
  options: Parameter[],
  jdbc: boolean,
  auth: boolean,
): void {
  const { engine } = input;
  const seen = new Set<string>();
  const tlsKey = tlsProperty(engine, jdbc).toLowerCase();
  const sqlAddress = engine === "sqlserver" && !input.host;
  for (const { key, value } of options) {
    const name = key.toLowerCase();
    let field:
      | "username"
      | "password"
      | "database"
      | "tls"
      | "host"
      | "port"
      | undefined;
    if (sqlAddress && name === "servername") field = "host";
    if (sqlAddress && name === "portnumber") field = "port";
    if (!auth && (jdbc || engine === "postgresql" || engine === "clickhouse")) {
      if (name === "user" || name === "username") field = "username";
      if (name === "password") field = "password";
    }
    if (
      (engine === "sqlserver" && ["databasename", "database"].includes(name)) ||
      (engine === "clickhouse" && !jdbc && name === "database")
    )
      field = "database";
    if (
      name &&
      (name === tlsKey ||
        (engine === "mongodb" && name === "ssl") ||
        (engine === "postgresql" &&
          name === "ssl" &&
          value.toLowerCase() === "true") ||
        (engine === "mysql" && name === "sslmode"))
    )
      field = "tls";
    if (!field) {
      input.params.push({ key, value });
      continue;
    }
    if (seen.has(field)) throw new Error("parameter");
    seen.add(field);
    if (field !== "tls") input[field] = value;
    else {
      let mode = value.toLowerCase();
      if (engine === "postgresql" && name === "ssl")
        mode = jdbc ? "verify-full" : "require";
      if (engine === "mariadb" && !jdbc) {
        if (mode !== "true" && mode !== "false") throw new Error("tls");
        mode = mode === "true" ? "verify-full" : "disable";
      }
      const match = engines[engine].modes.find(
        (m) => m && m.toLowerCase() === mode,
      );
      if (!match) throw new Error("tls");
      input.tls = match;
    }
  }
}

function identify(protocol: string): Engine {
  switch (protocol) {
    case "postgres":
    case "postgresql":
    case "jdbc:postgresql":
      return "postgresql";
    case "mysql":
    case "jdbc:mysql":
      return "mysql";
    case "mariadb":
    case "jdbc:mariadb":
      return "mariadb";
    case "mongodb":
    case "mongodb+srv":
      return "mongodb";
    case "redis":
    case "rediss":
      return "redis";
    case "jdbc:sqlserver":
      return "sqlserver";
    case "http":
    case "https":
    case "jdbc:clickhouse":
    case "jdbc:clickhouse:http":
    case "jdbc:clickhouse:https":
    case "jdbc:ch":
    case "jdbc:ch:http":
    case "jdbc:ch:https":
      return "clickhouse";
    default:
      throw new Error("syntax");
  }
}

export function parseConnection(text: string): Connection {
  const separator = text.indexOf("://");
  if (separator < 1) throw new Error("syntax");
  const protocol = text.slice(0, separator).trimStart().toLowerCase();
  const engine = identify(protocol);
  const jdbc = protocol.startsWith("jdbc:");
  const sql = engine === "sqlserver";
  const raw = jdbc && engine === "mariadb";
  const body = text.slice(separator + 3);
  if (!raw && !sql && /[#\s]/.test(body)) throw new Error("syntax");
  const [location, query] = splitFirst(body, sql ? ";" : "?");
  const [authority, path] = splitFirst(location, "/");
  if (
    (sql && location !== authority) ||
    (!raw && path.includes("/")) ||
    (engine === "clickhouse" && !jdbc && path)
  )
    throw new Error("syntax");
  const auth = authority.includes("@");
  if (auth && jdbc) throw new Error("syntax");
  const [credentials, endpoint] = auth
    ? splitFirst(authority, "@")
    : ["", authority];
  const [user, pass] = splitFirst(credentials, ":");
  const match = /^(\[[^\]]+\]|[^:]+)(?::(\d+))?$/.exec(endpoint);
  if (!match && !(sql && !endpoint)) throw new Error("host");
  const srv = protocol === "mongodb+srv";
  const tls =
    engine === "redis"
      ? String(protocol === "rediss")
      : engine === "clickhouse"
        ? String(protocol.endsWith("https"))
        : "";
  const input: Connection = {
    engine,
    host: match?.[1] ?? "",
    port: match?.[2] ?? (srv ? "" : defaultPort(engine, tls)),
    database: raw ? path : decodeURIComponent(path),
    username: decodeURIComponent(user),
    password: decodeURIComponent(pass),
    tls,
    params: [],
    ...(srv ? { srv: true } : {}),
  };
  const decode = (s: string) =>
    raw ? s : decodeURIComponent(jdbc ? s.replaceAll("+", " ") : s);
  const options = sql
    ? readProperties(query)
    : query
      ? query.split("&").map((pair) => {
          if (!pair.includes("=")) throw new Error("syntax");
          const [key, value] = splitFirst(pair, "=");
          return { key: decode(key), value: decode(value) };
        })
      : [];
  readOptions(input, options, jdbc, auth);
  validate(input);
  return input;
}
