// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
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

const engine = () => screen.getByRole("combobox", { name: "Database type" });
const tls = () =>
  screen.getByRole<HTMLSelectElement>("combobox", { name: "SSL/TLS" });
const summary = () => screen.getByText("Compare SSL/TLS options");
const guide = () =>
  screen.getByRole<HTMLTableElement>("table", { name: "SSL/TLS options" });

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});

it.each([
  ["postgresql", 7],
  ["mysql", 6],
  ["mariadb", 5],
  ["mongodb", 3],
  ["redis", 2],
  ["sqlserver", 4],
  ["clickhouse", 2],
] as const)(
  "explains each %s option and gives a use case",
  async (database, count) => {
    const user = renderBuilder();
    await user.selectOptions(engine(), database);
    await user.click(summary());

    const table = guide();
    expect(table).toBeVisible();
    const options = Array.from(tls().options);
    const rows = Array.from(table.tBodies[0].rows);
    expect(options).toHaveLength(count);
    expect(rows).toHaveLength(count);
    for (const option of options) {
      const button = within(table).getByRole("button", { name: option.text });
      const row = button.closest("tr");
      expect(row).not.toBeNull();
      expect(row!.cells).toHaveLength(3);
      const meaning = row!.cells[1].textContent.trim();
      const scenario = row!.cells[2].textContent.trim();
      expect(meaning).toMatch(/\w+\s+\w+/);
      expect(scenario).toMatch(/\w+\s+\w+/);
      expect(scenario).not.toBe(meaning);
    }
  },
);

it("describes the selected PostgreSQL mode without changing the generated URI on disclosure", async () => {
  const user = renderBuilder();
  await user.selectOptions(tls(), "verify-full");
  expect(tls()).toHaveAttribute("aria-describedby");
  expect(tls()).toHaveAccessibleDescription(/host\s*name/i);
  const uri = screen.getByText(
    /^postgresql:\/\/.*sslmode=verify-full/,
  ).textContent;
  expect(summary().closest("details")).not.toHaveAttribute("open");

  await user.click(summary());
  expect(guide()).toBeVisible();
  expect(tls()).toHaveValue("verify-full");
  expect(screen.getByText(uri!)).toBeVisible();
  await user.click(summary());
  expect(screen.getByText(uri!)).toBeVisible();
});

it("applies the comparison row to the selection, guidance and output", async () => {
  const user = renderBuilder();
  await user.selectOptions(tls(), "disable");
  await user.click(summary());
  expect(tls()).toHaveValue("disable");

  await user.click(
    within(guide()).getByRole("button", { name: "verify-full" }),
  );

  expect(tls()).toHaveValue("verify-full");
  expect(tls()).toHaveAccessibleDescription(/host\s*name/i);
  expect(
    screen.getByText(/^postgresql:\/\/.*sslmode=verify-full/),
  ).toBeVisible();
  expect(
    screen.getByText(/^jdbc:postgresql:\/\/.*sslmode=verify-full/),
  ).toBeVisible();
});

it("updates the MongoDB driver default as SRV toggles", async () => {
  const user = renderBuilder();
  await user.selectOptions(engine(), "mongodb");
  fireEvent.change(screen.getByLabelText("Host"), {
    target: { value: "db.example.org" },
  });
  expect(tls()).toHaveValue("");
  expect(tls()).toHaveAccessibleDescription(
    /off|disabled|without TLS|unencrypted|not enabled/i,
  );

  await user.click(screen.getByRole("checkbox", { name: /SRV/ }));
  expect(tls()).toHaveValue("");
  expect(tls()).toHaveAccessibleDescription(
    /enabled|TLS on|TLS is on|uses TLS|enables TLS/i,
  );
  await user.click(summary());
  expect(guide()).toHaveTextContent(tls().selectedOptions[0].text);
});

it("switches the current explanation and comparison to the imported MySQL SSL mode", async () => {
  const user = renderBuilder();
  fireEvent.change(screen.getByLabelText("Paste connection string"), {
    target: { value: "mysql://db.example:3306/app?ssl-mode=VERIFY_IDENTITY" },
  });
  await user.click(screen.getByRole("button", { name: "Parse" }));

  expect(tls()).toHaveValue("VERIFY_IDENTITY");
  expect(tls()).toHaveAccessibleDescription(/host\s*name/i);
  await user.click(summary());
  expect(guide()).toHaveTextContent("VERIFY_IDENTITY");
  expect(guide()).not.toHaveTextContent("verify-full");
});
