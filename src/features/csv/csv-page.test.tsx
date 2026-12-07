// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import Papa from "papaparse";
import { type ReactNode } from "react";
import { IntlProvider } from "use-intl";
import { afterEach, expect, it, vi } from "vitest";
import common from "../../../public/locales/en/common.json";
import csv from "../../../public/locales/en/csv.json";
import CsvPage from "./csv-page";

vi.mock("../../components/layout", () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("../../components/related-tools", () => ({ default: () => null }));
vi.mock("../../hooks/use-is-mobile", () => ({ useIsMobile: () => false }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function enterCsv() {
  render(
    <IntlProvider locale="en" messages={{ common, csv }}>
      <CsvPage />
    </IntlProvider>,
  );
  fireEvent.change(screen.getByPlaceholderText(csv.csvPlaceholder), {
    target: { value: "zip,active\n00120,true" },
  });
}

it("preserves identifiers by default and infers types only on request", async () => {
  enterCsv();
  const convert = screen.getByRole("button", { name: csv.csvToJson });
  const output = screen.getByPlaceholderText<HTMLTextAreaElement>(
    csv.jsonPlaceholder,
  );
  await screen.findByRole("cell", { name: "00120" });
  fireEvent.click(convert);
  expect(JSON.parse(output.value)).toEqual([{ zip: "00120", active: "true" }]);
  fireEvent.click(
    screen.getByRole("checkbox", { name: /infer|auto.?detect.*type/i }),
  );
  await screen.findByRole("cell", { name: "120" });
  fireEvent.click(convert);
  expect(JSON.parse(output.value)).toEqual([{ zip: 120, active: true }]);
});

it("reuses the parsed CSV for preview, validation, collapse and conversion", () => {
  vi.useFakeTimers();
  const parse = vi.spyOn(Papa, "parse");
  enterCsv();
  act(() => vi.runAllTimers());
  expect(screen.getByRole("table")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /CSV Preview/i }));
  fireEvent.click(screen.getByRole("button", { name: csv.csvToJson }));
  act(() => vi.runAllTimers());
  expect(
    parse.mock.calls.filter(([input]) =>
      Object.is(input, "zip,active\n00120,true"),
    ),
  ).toHaveLength(1);
});
