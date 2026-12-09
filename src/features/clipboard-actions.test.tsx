// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { type ReactNode } from "react";
import { IntlProvider } from "use-intl";
import { afterEach, expect, it, vi } from "vitest";
import common from "../../public/locales/en/common.json";
import diff from "../../public/locales/en/diff.json";
import jwt from "../../public/locales/en/jwt.json";
import password from "../../public/locales/en/password.json";
import uuid from "../../public/locales/en/uuid.json";
import { showToast } from "../libs/toast";
import DiffPage from "./diff/diff-page";
import JwtPage from "./jwt/jwt-page";
import PasswordPage from "./password/password-page";
import UuidPage from "./uuid/uuid-page";

vi.mock("../components/layout", () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("../components/related-tools", () => ({ default: () => null }));
vi.mock("../components/description-section", () => ({ default: () => null }));
vi.mock("../hooks/use-is-mobile", () => ({ useIsMobile: () => false }));
vi.mock("../libs/toast", () => ({ showToast: vi.fn() }));
vi.mock("../libs/jwt/main", async (original) => ({
  ...(await original<typeof import("../libs/jwt/main")>()),
  encode: async () => ({ token: "signed-token" }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  Reflect.deleteProperty(navigator, "clipboard");
});

const pages = {
  password: PasswordPage,
  uuid: UuidPage,
  "uuid-row": UuidPage,
  jwt: JwtPage,
  diff: DiffPage,
};
async function getAction(tool: keyof typeof pages) {
  const Page = pages[tool];
  render(
    <IntlProvider locale="en" messages={{ common, password, uuid, jwt, diff }}>
      <Page />
    </IntlProvider>,
  );
  if (tool === "jwt") {
    fireEvent.click(screen.getByRole("tab", { name: jwt.tabEncode }));
    const panel = within(screen.getByRole("tabpanel", { name: jwt.tabEncode }));
    fireEvent.change(panel.getByPlaceholderText(jwt.secretPlaceholder), {
      target: { value: "example key" },
    });
    fireEvent.click(panel.getByRole("button", { name: jwt.generate }));
    const button = panel.getByText(common.copy, { selector: "button" });
    await waitFor(() => expect(button).toBeEnabled());
    return button;
  }
  if (tool === "diff") {
    fireEvent.change(screen.getByPlaceholderText(diff.textAPlaceholder), {
      target: { value: "before" },
    });
    fireEvent.change(screen.getByPlaceholderText(diff.textBPlaceholder), {
      target: { value: "after" },
    });
    const button = screen.getByRole("button", { name: diff.copyDiff });
    await waitFor(() => expect(button).toBeEnabled());
    return button;
  }
  if (tool === "uuid-row") {
    fireEvent.change(screen.getByRole("slider"), { target: { value: "2" } });
    const buttons = screen.getAllByRole("button", { name: common.copy });
    expect(buttons.length).toBeGreaterThanOrEqual(3);
    return buttons[0];
  }
  return screen.getByText(common.copy, { selector: "button" });
}

it.each(Object.keys(pages) as (keyof typeof pages)[])(
  "reports clipboard rejection without premature success on %s",
  async (tool) => {
    let deny!: () => void;
    const write = new Promise<void>((_, reject) => {
      deny = () => reject(new DOMException("Denied", "NotAllowedError"));
    });
    // A buggy consumer that ignores the write still needs a handled Promise in the test.
    void write.catch(() => {});
    const writeText = vi.fn(() => write);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    const action = await getAction(tool);
    vi.mocked(showToast).mockClear();
    fireEvent.click(action);
    expect(writeText).toHaveBeenCalledOnce();
    expect
      .soft(
        vi.mocked(showToast).mock.calls.some(([, kind]) => kind === "success"),
      )
      .toBe(false);
    await act(async () => {
      deny();
      await write.catch(() => {});
    });
    expect(
      vi.mocked(showToast).mock.calls.some(([, kind]) => kind === "danger"),
    ).toBe(true);
  },
);
