// @vitest-environment jsdom
import { useState } from "react";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import type { KeyValue } from "../../libs/httpclient/types";
import { KeyValueEditor } from "./key-value-editor";

vi.mock("use-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

afterEach(cleanup);

function Editor({ suggestions }: { suggestions?: string[] }) {
  const [pairs, setPairs] = useState<KeyValue[]>([]);
  return <KeyValueEditor pairs={pairs} onChange={setPairs} suggestions={suggestions} />;
}

it("navigates header suggestions while focus stays in the input", async () => {
  const user = userEvent.setup();
  render(<Editor suggestions={["Accept", "Accept-Encoding"]} />);
  const input = screen.getByRole("combobox", { name: "Key" });
  expect(input).toHaveAttribute("aria-expanded", "false");
  await user.type(input, "acc");
  const list = screen.getByRole("listbox", { name: "Key" });
  expect(input).toHaveAttribute("aria-controls", list.id);
  expect(input).toHaveAttribute("aria-expanded", "true");

  await user.keyboard("{ArrowDown}{ArrowDown}");
  const option = within(list).getByRole("option", { name: "Accept-Encoding", selected: true });
  expect(input).toHaveAttribute("aria-activedescendant", option.id);
  expect(input).toHaveFocus();
  await user.keyboard("{ArrowUp}{Enter}");
  expect(input).toHaveValue("Accept");
  expect(input).toHaveAttribute("aria-expanded", "false");
  expect(input).not.toHaveAttribute("aria-activedescendant");

  await user.clear(input);
  await user.type(input, "a");
  await user.keyboard("{ArrowDown}{Escape}");
  expect(input).toHaveValue("a");
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  await user.type(input, "-custom");
  expect(input).toHaveValue("a-custom");
});

it("keeps rows without suggestions as ordinary text inputs", async () => {
  const user = userEvent.setup();
  render(<Editor />);
  const input = screen.getByRole("textbox", { name: "Key" });
  await user.type(input, "page");
  expect(input).toHaveValue("page");
  expect(input).not.toHaveAttribute("aria-expanded");
  expect(input).not.toHaveAttribute("aria-controls");
  expect(screen.queryByRole("listbox", { hidden: true })).not.toBeInTheDocument();
});
