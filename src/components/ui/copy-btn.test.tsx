// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IntlProvider } from "use-intl";
import { afterEach, expect, it, vi } from "vitest";
import common from "../../../public/locales/en/common.json";
import * as toast from "../../libs/toast";
import { CopyButton } from "./copy-btn";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("shows a failure and allows retry when the clipboard rejects a write", async () => {
  const user = userEvent.setup();
  const showToast = vi.spyOn(toast, "showToast");
  vi.spyOn(navigator.clipboard, "writeText").mockRejectedValueOnce(
    new Error("Permission denied"),
  );
  render(
    <IntlProvider locale="en" messages={{ common }}>
      <CopyButton getContent={() => "false"} label="Copy JSON" />
    </IntlProvider>,
  );

  const copy = screen.getByRole("button", { name: "Copy JSON" });
  await user.click(copy);
  await waitFor(() =>
    expect(showToast.mock.calls.some(([, kind]) => kind === "danger")).toBe(
      true,
    ),
  );
  expect(copy).toHaveAccessibleName("Copy JSON");

  await user.click(copy);
  expect(await navigator.clipboard.readText()).toBe("false");
  expect(copy).toHaveAccessibleName("Copied");
});
