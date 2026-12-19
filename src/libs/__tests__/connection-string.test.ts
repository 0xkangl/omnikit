import { describe, expect, it } from "vitest";
import {
  buildConnections,
  parseConnection,
  type Connection,
} from "../connection-string";

// 依据 docs/specs/connection-string.md 覆盖各驱动的格式、转义和脱敏约定。
const base: Connection = {
  engine: "postgresql",
  host: "db.example",
  port: "5432",
  database: "app",
  username: "a@b:+",
  password: "x/?#%40 &+=汉",
  tls: "verify-full",
  params: [],
};

describe("connection string formats", () => {
  it("escapes each component once and separates JDBC credentials from the authority", () => {
    const results = buildConnections(base);
    const uri = results.find(({ label }) => label === "URI");
    const jdbc = results.find(({ label }) => label === "JDBC");

    expect(uri?.value).toBe(
      "postgresql://a%40b%3A%2B:x%2F%3F%23%2540%20%26%2B%3D%E6%B1%89@db.example:5432/app?sslmode=verify-full",
    );
    expect(jdbc?.value).toMatch(/^jdbc:postgresql:\/\/db\.example:5432\/app\?/);
    expect(jdbc?.value).toContain("user=a%40b%3A%2B");
    expect(jdbc?.value).toContain(
      "password=x%2F%3F%23%2540%20%26%2B%3D%E6%B1%89",
    );
    expect(jdbc?.value).toContain("sslmode=verify-full");
  });

  it.each([
    [
      "postgresql",
      "5432",
      "verify-full",
      ["postgresql://", "jdbc:postgresql://"],
    ],
    ["mysql", "3306", "VERIFY_IDENTITY", ["mysql://", "jdbc:mysql://"]],
    ["mariadb", "3306", "verify-full", ["mariadb://"]],
    ["mongodb", "27017", "true", ["mongodb://"]],
    ["redis", "6379", "true", ["rediss://"]],
    ["redis", "6379", "false", ["redis://"]],
    ["sqlserver", "1433", "strict", ["jdbc:sqlserver://"]],
    ["clickhouse", "8443", "true", ["https://", "jdbc:clickhouse:https://"]],
    ["clickhouse", "8123", "false", ["http://", "jdbc:clickhouse:http://"]],
  ] as const)(
    "round-trips credentials and TLS for %s on %s (%s)",
    (engine, port, tls, prefixes) => {
      const input = {
        ...base,
        engine,
        port,
        database: engine === "redis" ? "3" : "app",
        tls,
      };

      const results = buildConnections(input);

      for (const prefix of prefixes) {
        expect(results.some(({ value }) => value.startsWith(prefix))).toBe(
          true,
        );
      }
      for (const { value, redacted } of results) {
        expect(parseConnection(value)).toEqual(input);
        expect(redacted).not.toContain("x%2F");
        expect(redacted).not.toContain(input.password);
        expect(redacted).not.toBe(value);
      }
    },
  );

  it("omits lossy MariaDB JDBC output when an ampersand would split a property", () => {
    const results = buildConnections({
      ...base,
      engine: "mariadb",
      port: "3306",
    });

    expect(results).toHaveLength(1);
    expect(results[0].value).toContain("?ssl=true");
    expect(results[0].value).toContain("%26");
  });

  it("keeps literal percent escapes in MariaDB Connector/J properties", () => {
    const input: Connection = {
      ...base,
      engine: "mariadb",
      port: "3306",
      password: "p%40+/@:",
      tls: "disable",
    };
    const results = buildConnections(input);
    const jdbc = results.find(({ label }) => label === "JDBC");
    expect(jdbc?.value).toMatch(/^jdbc:mariadb:\/\/db\.example:3306\/app\?/);
    expect(jdbc?.value).toContain("password=p%40+/@:");
    expect(jdbc?.value).toContain("sslMode=disable");
    expect(results.find(({ label }) => label === "URI")?.value).toContain(
      "ssl=false",
    );
    for (const { value } of results) {
      expect(parseConnection(value)).toEqual(input);
    }
  });

  it("sets the ClickHouse database as an HTTP parameter and a JDBC path", () => {
    const output = buildConnections({
      ...base,
      engine: "clickhouse",
      port: "8443",
      tls: "true",
    });
    const http = output.find(({ value }) => value.startsWith("https://"));
    const jdbc = output.find(({ value }) => value.startsWith("jdbc:"));
    expect(http?.value).toContain("db.example:8443/?");
    expect(http?.value).toMatch(/[?&]database=app(?:&|$)/);
    expect(jdbc?.value).toContain("db.example:8443/app?");
  });

  it("preserves a MongoDB SRV host without injecting a port", () => {
    const uri =
      "mongodb+srv://cluster.example.org/app?tls=true&retryWrites=true";
    const parsed = parseConnection(uri);

    expect(parsed).toMatchObject({
      engine: "mongodb",
      srv: true,
      host: "cluster.example.org",
      port: "",
      tls: "true",
      params: [{ key: "retryWrites", value: "true" }],
    });
    expect(buildConnections(parsed)[0].value).toContain(
      "mongodb+srv://cluster.example.org/app?",
    );
  });

  it("keeps the IPv6 address separate from the port", () => {
    const input = parseConnection("postgresql://[2001:db8::1]:6543/app");
    expect(input.port).toBe("6543");
    for (const { value } of buildConnections(input)) {
      expect(value).toContain("//[2001:db8::1]:6543/app");
    }
  });

  it("removes every extra parameter value from redacted outputs", () => {
    const params = [
      { key: "sslpassword", value: "notpublic" },
      { key: "application_name", value: "alsohidden" },
    ];
    for (const { value, redacted } of buildConnections({ ...base, params })) {
      expect(value).toContain("notpublic");
      expect(redacted).not.toContain("notpublic");
      expect(redacted).not.toContain("alsohidden");
      expect(redacted).toContain("a%40b%3A%2B");
      expect(redacted).toContain("sslmode=verify-full");
    }
  });

  it("uses each MySQL client's SSL mode spelling", () => {
    const outputs = buildConnections({
      ...base,
      engine: "mysql",
      port: "3306",
      tls: "VERIFY_IDENTITY",
    });

    expect(outputs.find(({ label }) => label === "URI")?.value).toContain(
      "ssl-mode=VERIFY_IDENTITY",
    );
    expect(outputs.find(({ label }) => label === "JDBC")?.value).toContain(
      "sslMode=VERIFY_IDENTITY",
    );
  });

  it("uses JDBC braces and doubles literal closing braces in SQL Server properties", () => {
    const input: Connection = {
      ...base,
      engine: "sqlserver",
      port: "1433",
      username: "dev;team",
      password: "p;{}=%20",
      tls: "true",
      params: [{ key: "applicationName", value: "api;worker" }],
    };

    const [{ value, redacted }] = buildConnections(input);

    expect(value).toContain(";databaseName=app");
    expect(value).toContain(";user={dev;team}");
    expect(value).toContain(";password={p;{}}=%20}");
    expect(value).toContain(";encrypt=true");
    expect(value).toContain(";applicationName={api;worker}");
    expect(redacted).not.toContain("p;{");
    expect(parseConnection(value)).toEqual(input);
  });

  it("decodes individual fields, preserves literal + in userinfo and skips blank rows", () => {
    const parsed = parseConnection(
      "postgresql://a+b:p%2540%3A@db.example:5432/app?application_name=A%26B%2BX%3DY&connect_timeout=10",
    );

    expect(parsed).toEqual({
      ...base,
      username: "a+b",
      password: "p%40:",
      tls: "",
      params: [
        { key: "application_name", value: "A&B+X=Y" },
        { key: "connect_timeout", value: "10" },
      ],
    });
    const results = buildConnections({
      ...parsed,
      params: [{ key: "", value: "" }, ...parsed.params],
    });
    for (const { value } of results) {
      expect(value).not.toContain("sslmode");
      expect(parseConnection(value)).toEqual(parsed);
    }
  });

  it.each([
    "not a URI",
    "ftp://db.example",
    "postgresql://user:%ZZ@db.example/app",
    "postgresql://db.example:65536/app",
    "postgresql://db.example:0/app",
    "postgresql://db.example/app?sslmode=maybe",
    "mongodb://db.example/app?tls=true&tls=false",
    "jdbc:sqlserver://db.example;password={unterminated",
    "redis://db.example/hello",
    "mongodb+srv://cluster.example.org:27017/app",
  ])("rejects malformed or unsupported input %s", (text) => {
    expect(() => parseConnection(text)).toThrow();
  });

  it.each([
    { host: "" },
    { host: "localhost@other.example" },
    { host: "999.999.99.1" },
    { host: "trusted.example:5432@attacker.example" },
    { port: "1.2" },
    { tls: "unknown" },
    { params: [{ key: "", value: "orphan" }] },
    { params: [{ key: "user", value: "override" }] },
    { params: [{ key: "password", value: "override" }] },
    { params: [{ key: "sslmode", value: "disable" }] },
  ])("rejects invalid fields and overrides %o", (overrides) => {
    expect(() => buildConnections({ ...base, ...overrides })).toThrow();
  });
});

describe("driver-specific boundaries", () => {
  it.each(["verify-ca", "trust"])(
    "preserves MariaDB %s without mapping it to a boolean SSL option",
    (tls) => {
      const input: Connection = {
        ...base,
        engine: "mariadb",
        port: "3306",
        password: "p%20+",
        tls,
      };

      const results = buildConnections(input);

      expect(results).toHaveLength(1);
      expect(results[0].value).toMatch(/^jdbc:mariadb:\/\//);
      expect(results[0].value).toContain("sslMode=" + tls);
      expect(parseConnection(results[0].value)).toEqual(input);
    },
  );

  it("preserves ordered MongoDB read preference tags including the empty fallback", () => {
    const input = parseConnection(
      "mongodb://db.example:27017/app?readPreference=secondary&readPreferenceTags=dc:ny,rack:r1&readPreferenceTags=dc:ny&readPreferenceTags=",
    );

    expect(input.params).toEqual([
      { key: "readPreference", value: "secondary" },
      { key: "readPreferenceTags", value: "dc:ny,rack:r1" },
      { key: "readPreferenceTags", value: "dc:ny" },
      { key: "readPreferenceTags", value: "" },
    ]);
    const [uri] = buildConnections(input);
    expect(parseConnection(uri.value)).toEqual(input);
  });

  it("matches the SQL Server brace example for one right brace and preserves quoted whitespace", () => {
    const input: Connection = {
      ...base,
      engine: "sqlserver",
      port: "1433",
      username: ' dev";x ',
      password: "}",
      tls: "false",
    };

    const [{ value }] = buildConnections(input);

    expect(value).toContain(';user={ dev";x }');
    expect(value).toContain(";password={}}}");
    expect(value).toContain(";encrypt=false");
    expect(parseConnection(value)).toEqual(input);
  });

  it.each([
    "postgresql://db.example:abc/app",
    "mariadb://db.example:3306/app?ssl=constructor",
    "postgresql://999.999.99.1:5432/app",
    "postgresql://user@trusted.example@attacker.example:5432/app",
    "postgresql://db.example:5432/app?application_name=%E0%A4%A",
    "mongodb://%FF@db.example:27017/app",
    "redis://db.example:6379/%ZZ",
    "mysql://db.example:3306.5/app",
    "postgresql://db.example:-1/app",
    "postgresql://db.example:5432/app?sslmode=disable&sslmode=require",
    "mongodb+srv://cluster.example.org,other.example.org/app",
    "mongodb+srv://[::1]/app",
    "mongodb://db.example/app?tls=true&ssl=false",
    "jdbc:sqlserver://db.example:1433;encrypt=true;encrypt=false",
    "jdbc:sqlserver://db.example:1433;user={admin}suffix",
  ])("rejects ambiguous properties and malformed endpoints %s", (text) => {
    expect(() => parseConnection(text)).toThrow();
  });
});

describe("driver compatibility", () => {
  it("uses serverName and portNumber properties for SQL Server IPv6", () => {
    const input: Connection = {
      ...base,
      engine: "sqlserver",
      host: "2001:db8::1",
      port: "1433",
      tls: "true",
    };

    const [{ value }] = buildConnections(input);

    expect(value).toMatch(/^jdbc:sqlserver:\/\/;/);
    expect(value).toContain(";serverName=2001:db8::1");
    expect(value).toContain(";portNumber=1433");
    expect(parseConnection(value)).toEqual(input);
  });

  it.each(["", "   ", "="])(
    "only offers HTTP when ClickHouse JDBC cannot represent a property with value %j",
    (value) => {
      const input: Connection = {
        ...base,
        engine: "clickhouse",
        port: "8443",
        tls: "true",
        params: [{ key: "query_id", value }],
      };

      const outputs = buildConnections(input);

      expect(outputs).toHaveLength(1);
      expect(outputs[0].value).toMatch(/^https:\/\//);
      expect(parseConnection(outputs[0].value)).toEqual(input);
    },
  );

  it.each([
    ["postgresql://db.example:5432/app?ssl=true", "require"],
    ["jdbc:postgresql://db.example:5432/app?ssl=true", "verify-full"],
  ])(
    "interprets ssl=true according to the source driver in %s",
    (source, mode) => {
      const parsed = parseConnection(source);

      expect(parsed.tls).toBe(mode);
      expect(parsed.params).toEqual([]);
      for (const { value } of buildConnections(parsed)) {
        expect(value).toContain("sslmode=" + mode);
        expect(value).not.toContain("ssl=true");
      }
    },
  );
});
