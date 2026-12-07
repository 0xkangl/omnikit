// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { IntlProvider } from "use-intl";
import { afterEach, expect, it } from "vitest";
import common from "../../../public/locales/en/common.json";
import FloatingToolbar from "../floating-toolbar";

afterEach(cleanup);

it("keeps tool and theme controls without offering language switching in the fullscreen toolbar", () => {
  render(
    <IntlProvider locale="en" messages={{ common }}>
      <FloatingToolbar />
    </IntlProvider>,
  );
  const toolbar = within(screen.getByRole("toolbar", { name: "Floating toolbar" }));

  expect(toolbar.getByRole("button", { name: "Tools" })).toBeInTheDocument();
  expect(toolbar.getByRole("button", { name: "Switch to dark mode" })).toBeInTheDocument();
  expect(toolbar.queryByRole("button", { name: /language/i })).not.toBeInTheDocument();
});
