// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode } from "react";
import { IntlProvider } from "use-intl";
import { afterEach, expect, it, vi } from "vitest";
import common from "../../../public/locales/en/common.json";
import password from "../../../public/locales/en/password.json";
import { STORAGE_KEYS } from "../../libs/storage-keys";
import PasswordPage from "./password-page";

vi.mock("../../libs/toast", () => ({ showToast: vi.fn() }));
vi.mock("../../components/layout", () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("../../components/related-tools", () => ({ default: () => null }));
vi.mock("../../components/description-section", () => ({
  default: () => null,
}));

const SAVED_PASSWORDS_KEY =
  (STORAGE_KEYS as Record<string, string>).savedPasswords ?? "okrun:sp";

function mockClipboard() {
  let latest = "";
  const writeText = vi.fn(async (value: string) => {
    latest = value;
  });
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
  return {
    writeText,
    readCopied() {
      const copyButtons = screen.getAllByRole("button", { name: common.copy });
      fireEvent.click(copyButtons[0]);
      return latest;
    },
  };
}

function renderPasswordPage() {
  return render(
    <IntlProvider locale="en" messages={{ password, common }}>
      <PasswordPage />
    </IntlProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  localStorage.clear();
  Reflect.deleteProperty(navigator, "clipboard");
});

it("generates a password on mount, regenerates on click, and toggles visibility", () => {
  const clipboard = mockClipboard();
  renderPasswordPage();

  const initial = clipboard.readCopied();
  expect(initial).toHaveLength(16);

  fireEvent.click(screen.getByRole("button", { name: password.hidePassword }));
  expect(
    screen.getByRole("button", { name: password.showPassword }),
  ).toBeVisible();
  expect(document.body.textContent).toContain("\u2022");

  fireEvent.click(screen.getByRole("button", { name: password.showPassword }));
  expect(
    screen.getByRole("button", { name: password.hidePassword }),
  ).toBeVisible();

  fireEvent.click(
    screen.getByRole("button", { name: password.generatePassword }),
  );
  const regenerated = clipboard.readCopied();
  expect(regenerated).toHaveLength(16);
  expect(regenerated).not.toBe(initial);
});

it("switches between Random and Memorable password modes", () => {
  const clipboard = mockClipboard();
  renderPasswordPage();

  fireEvent.click(screen.getByRole("button", { name: password.memorable }));
  expect(screen.getByLabelText(password.capitalize)).toBeInTheDocument();
  expect(screen.getByLabelText(password.fullWords)).toBeInTheDocument();
  const memorable = clipboard.readCopied();
  expect(memorable.split("-")).toHaveLength(6);

  fireEvent.click(screen.getByRole("button", { name: password.random }));
  expect(screen.getByLabelText(password.uppercase)).toBeInTheDocument();
  const random = clipboard.readCopied();
  expect(random).toHaveLength(16);
});

it("updates length via both the native range slider and numeric input", () => {
  const clipboard = mockClipboard();
  renderPasswordPage();

  const slider = screen.getByRole("slider");
  expect(slider).toBeInstanceOf(HTMLInputElement);
  expect(slider).toHaveAttribute("type", "range");

  const numberInput = screen.getByRole("spinbutton");
  expect(numberInput).toBeInstanceOf(HTMLInputElement);
  expect(numberInput).toHaveAttribute("type", "number");

  fireEvent.change(slider, { target: { value: "24" } });
  expect(numberInput).toHaveValue(24);
  expect(clipboard.readCopied()).toHaveLength(24);

  fireEvent.change(numberInput, { target: { value: "32" } });
  expect(slider).toHaveValue("32");
  expect(clipboard.readCopied()).toHaveLength(32);
});

it("sends the generated password to the Strength Checker tab", () => {
  const clipboard = mockClipboard();
  renderPasswordPage();

  const generated = clipboard.readCopied();
  expect(generated).toHaveLength(16);

  fireEvent.click(
    screen.getByRole("button", { name: password.checkThisPassword }),
  );

  expect(
    screen.getByRole("tab", { name: password.tabChecker }),
  ).toHaveAttribute("aria-selected", "true");
  expect(screen.getByLabelText(password.enterPassword)).toHaveValue(generated);
});

it("does not expose browser saving and never persists passwords to localStorage", () => {
  const setItem = vi.spyOn(Storage.prototype, "setItem");
  renderPasswordPage();

  expect(
    screen.queryByRole("button", {
      name: /save to this browser|bookmark/i,
    }),
  ).not.toBeInTheDocument();

  fireEvent.click(
    screen.getByRole("button", { name: password.generatePassword }),
  );
  fireEvent.click(screen.getByRole("button", { name: password.memorable }));
  fireEvent.click(screen.getByRole("button", { name: password.random }));

  expect(setItem).not.toHaveBeenCalledWith(
    SAVED_PASSWORDS_KEY,
    expect.anything(),
  );
  expect(localStorage.getItem(SAVED_PASSWORDS_KEY)).toBeNull();
});

it("continues generating cleanly when localStorage throws SecurityError", () => {
  const blocked = () => {
    throw new DOMException("Blocked", "SecurityError");
  };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);

  renderPasswordPage();
  fireEvent.click(
    screen.getByRole("button", { name: password.generatePassword }),
  );
  expect(
    screen.getByRole("button", { name: password.hidePassword }),
  ).toBeEnabled();
});
