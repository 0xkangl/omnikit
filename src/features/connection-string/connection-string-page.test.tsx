// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IntlProvider } from "use-intl";
import { afterEach, expect, it } from "vitest";
import common from "../../../public/locales/en/common.json";
import messages from "../../../public/locales/en/connection-string.json";
import tools from "../../../public/locales/en/tools.json";
import { PathProvider } from "../../i18n/navigation";
import ConnectionStringPage from "./connection-string-page";

function renderBuilder() {
  const user = userEvent.setup();
  render(
    <IntlProvider
      locale="en"
      messages={{ common, tools, "connection-string": messages }}
    >
      <PathProvider path="/connection-string">
        <ConnectionStringPage />
      </PathProvider>
    </IntlProvider>,
  );
  return user;
}

function input(label: string) {
  return screen.getByLabelText<HTMLInputElement>(label);
}

function button(name: string) {
  return screen.getByRole("button", { name });
}

function setInput(label: string, value: string) {
  fireEvent.change(input(label), { target: { value } });
}

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});

it("switches the default port, TLS settings and output formats with the engine", async () => {
  const user = renderBuilder();
  const engine = screen.getByRole("combobox", { name: "Database type" });
  const tls = () => screen.getByRole("combobox", { name: "SSL/TLS" });

  expect(input("Port").value).toBe("5432");
  await user.selectOptions(tls(), "verify-full");
  expect(document.body).toHaveTextContent("sslmode=verify-full");
  await user.selectOptions(engine, "redis");

  expect(input("Port").value).toBe("6379");
  expect(
    screen.queryByRole("button", { name: "Copy full JDBC" }),
  ).not.toBeInTheDocument();
  expect(document.body).not.toHaveTextContent("sslmode=verify-full");
  await user.selectOptions(tls(), "true");
  expect(document.body).toHaveTextContent("rediss://");
  await user.selectOptions(tls(), "false");
  expect(document.body).toHaveTextContent("redis://");
});

it("uses the standard ClickHouse port for each HTTP transport", async () => {
  const user = renderBuilder();
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Database type" }),
    "clickhouse",
  );
  const tls = screen.getByRole("combobox", { name: "SSL/TLS" });
  await user.selectOptions(tls, "true");
  expect(input("Port").value).toBe("8443");
  await user.selectOptions(tls, "false");
  expect(input("Port").value).toBe("8123");
});

it("adds, edits and removes parameter rows, keeping the remaining pair intact", async () => {
  const user = renderBuilder();

  await user.click(button("Add parameter"));
  setInput("Parameter key 1", "application_name");
  setInput("Parameter value 1", "a&b+c");
  await user.click(button("Add parameter"));
  setInput("Parameter key 2", "connect_timeout");
  setInput("Parameter value 2", "12");
  await user.click(button("Copy redacted URI"));
  expect(await navigator.clipboard.readText()).not.toContain("a%26b");
  await user.click(button("Copy full URI"));
  expect(await navigator.clipboard.readText()).toContain(
    "application_name=a%26b%2Bc&connect_timeout=12",
  );

  await user.click(button("Remove parameter 1"));
  expect(input("Parameter key 1")).toHaveValue("connect_timeout");
  expect(input("Parameter value 1")).toHaveValue("12");
  expect(document.body).not.toHaveTextContent("application_name=a%26b");
  await user.click(button("Remove parameter 1"));
  expect(screen.queryByLabelText("Parameter key 1")).not.toBeInTheDocument();
  expect(document.body).not.toHaveTextContent("connect_timeout=12");
});

it("toggles pasted credentials by keyboard independently of the password and output", async () => {
  const user = renderBuilder();
  const source = input("Paste connection string");
  const uri = "postgresql://user:p%40ss@db.example:5432/app";
  setInput("Username", "alice");
  setInput("Password", "form/secret");
  await user.click(source);
  await user.paste(uri);
  expect(source).toHaveAttribute("type", "password");
  expect(source).toHaveValue(uri);

  await user.tab();
  expect(button("Show connection string")).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(source).toHaveAttribute("type", "text");
  expect(source).toHaveValue(uri);
  expect(button("Hide connection string")).toHaveFocus();
  expect(input("Password")).toHaveAttribute("type", "password");
  expect(document.body).not.toHaveTextContent("form%2Fsecret");

  await user.keyboard(" ");
  expect(source).toHaveAttribute("type", "password");
  expect(source).toHaveValue(uri);
  await user.click(button("Show password"));
  expect(source).toHaveAttribute("type", "password");
  await user.click(button("Show connection string"));
  expect(source).toHaveAttribute("type", "text");
  expect(input("Password")).toHaveAttribute("type", "text");
  expect(document.body).toHaveTextContent("form%2Fsecret");
});

it.each(["clear", "reset", "switch engine"])(
  "clears and masks a revealed connection string on %s",
  async (action) => {
    const user = renderBuilder();
    const source = input("Paste connection string");
    setInput("Paste connection string", "postgresql://db.example:5432/app");
    await user.click(button("Show connection string"));
    expect(source).toHaveAttribute("type", "text");

    if (action === "clear") {
      await user.clear(source);
    } else if (action === "reset") {
      await user.click(button("Reset"));
    } else {
      await user.selectOptions(
        screen.getByRole("combobox", { name: "Database type" }),
        "redis",
      );
    }

    expect(source).toHaveValue("");
    expect(source).toHaveAttribute("type", "password");
  },
);

it.each([
  { isComposing: true, keyCode: 13 },
  { isComposing: false, keyCode: 229 },
])(
  "ignores IME Enter (isComposing=$isComposing, keyCode=$keyCode) and parses on ordinary Enter",
  async (event) => {
    const user = renderBuilder();
    const source = input("Paste connection string");
    const uri = "postgresql://db.example:5432/app";
    setInput("Host", "kept.example");
    setInput("Paste connection string", uri);
    await user.click(source);

    fireEvent.keyDown(source, { key: "Enter", ...event });

    expect(input("Host")).toHaveValue("kept.example");
    expect(source).toHaveValue(uri);

    await user.keyboard("{Enter}");

    expect(input("Host")).toHaveValue("db.example");
    expect(source).toHaveValue("");
  },
);

it("keeps the existing form after an invalid import, then decodes a valid URI", async () => {
  const user = renderBuilder();
  await user.click(button("Show password"));
  setInput("Host", "kept.example");
  const source = input("Paste connection string");
  const invalid = "postgresql://broken:%ZZ@invalid.example:5432/app";
  setInput("Paste connection string", invalid);
  await user.click(button("Show connection string"));
  await user.click(button("Parse"));
  expect(input("Host")).toHaveValue("kept.example");
  expect(screen.getByRole("alert")).toBeVisible();
  expect(source).toHaveValue(invalid);
  expect(source).toHaveAttribute("type", "text");

  setInput(
    "Paste connection string",
    "mongodb://a%40b:" +
      "p%3A%2F%2B%2540" +
      "@db.example:27018/app?tls=true&authSource=admin",
  );
  expect(source).toHaveAttribute("type", "text");
  await user.click(button("Parse"));

  expect(screen.getByRole("combobox", { name: "Database type" })).toHaveValue(
    "mongodb",
  );
  expect(screen.getByRole("combobox", { name: "SSL/TLS" })).toHaveValue("true");
  expect(input("Host")).toHaveValue("db.example");
  expect(input("Port").value).toBe("27018");
  expect(input("Username")).toHaveValue("a@b");
  expect(input("Password")).toHaveValue("p:/+%40");
  expect(input("Password")).toHaveAttribute("type", "password");
  expect(input("Parameter key 1")).toHaveValue("authSource");
  expect(input("Parameter value 1")).toHaveValue("admin");
  expect(source).toHaveValue("");
  expect(source).toHaveAttribute("type", "password");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

it("copies full and redacted outputs independently of password visibility without persisting secrets", async () => {
  const user = renderBuilder();
  setInput("Username", "a@b");
  setInput("Password", "secret/@+");

  expect(input("Password")).toHaveAttribute("type", "password");
  expect(document.body).not.toHaveTextContent("secret%2F%40%2B");
  expect(document.body).not.toHaveTextContent("secret/@+");
  for (const format of ["URI", "JDBC"]) {
    await user.click(button("Copy full " + format));
    const full = await navigator.clipboard.readText();
    expect(full).toContain("secret%2F%40%2B");
    expect(full).toContain("a%40b");

    await user.click(button("Copy redacted " + format));
    const redacted = await navigator.clipboard.readText();
    expect(redacted).toContain("postgresql://");
    expect(redacted).not.toContain("secret");
  }
  await user.click(button("Show password"));
  expect(input("Password")).toHaveAttribute("type", "text");
  expect(document.body).toHaveTextContent("secret%2F%40%2B");
  expect(JSON.stringify([localStorage, sessionStorage])).not.toContain(
    "secret",
  );
});

it("opens the escaping reference on demand and starts collapsed on each visit", async () => {
  const user = renderBuilder();
  const title = screen.getByText("Escaping reference");
  const example = () => screen.getByText("Space", { selector: "th" });
  expect(example()).not.toBeVisible();

  await user.click(title);
  expect(example()).toBeVisible();
  await user.click(title);
  expect(example()).not.toBeVisible();

  await user.click(title);
  expect(example()).toBeVisible();
  cleanup();
  renderBuilder();
  expect(example()).not.toBeVisible();
});

it("switches the escaping reference with the driver without echoing credentials", async () => {
  const user = renderBuilder();
  await user.click(screen.getByText("Escaping reference"));
  const reference = () =>
    screen.getByRole("table", { name: "Escaping reference" });
  setInput("Username", "test-person@db");
  setInput("Password", "demo-content+&");
  await user.click(button("Show password"));

  const uri = reference();
  expect(uri).toBeVisible();
  for (const escaped of ["%40", "%2B", "%25", "%26"]) {
    expect(uri).toHaveTextContent(escaped);
  }
  expect(uri).not.toHaveTextContent(/test-person|demo-content/);

  await user.selectOptions(
    screen.getByRole("combobox", { name: "Database type" }),
    "sqlserver",
  );
  const jdbc = reference();
  expect(jdbc).toBeVisible();
  expect(jdbc).toHaveTextContent("{}}}");
  expect(jdbc).not.toHaveTextContent("%40");
  expect(jdbc).not.toHaveTextContent(/test-person|demo-content/);

  await user.click(button("Reset"));
  expect(reference()).toBeVisible();
});

it("respects a custom ClickHouse port when switching transports", async () => {
  const user = renderBuilder();
  await user.selectOptions(
    screen.getByRole("combobox", { name: "Database type" }),
    "clickhouse",
  );
  setInput("Port", "9123");
  const tls = screen.getByRole("combobox", { name: "SSL/TLS" });

  await user.selectOptions(tls, "true");
  expect(input("Port").value).toBe("9123");
  await user.selectOptions(tls, "false");
  expect(input("Port").value).toBe("9123");
});
