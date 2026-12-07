// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { type ReactNode } from "react";
import { IntlProvider } from "use-intl";
import { afterEach, expect, it, vi } from "vitest";
import common from "../../../public/locales/en/common.json";
import password from "../../../public/locales/en/password.json";
import { showToast } from "../../libs/toast";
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

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.clearAllMocks();
  localStorage.clear();
});

function openGenerator() {
  render(
    <IntlProvider locale="en" messages={{ password, common }}>
      <PasswordPage />
    </IntlProvider>,
  );
  fireEvent.click(
    screen.getByRole("button", { name: password.generatePassword }),
  );
  expect(
    screen.getByRole("button", { name: password.hidePassword }),
  ).toBeEnabled();
}

it("continues generating when browser storage is unavailable", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new DOMException("Blocked", "SecurityError");
  });
  openGenerator();
});

it.each(["null", "{}", '[{"type":"Random","password":null}]'])(
  "ignores invalid saved password data %s",
  (data) => {
    localStorage.setItem(STORAGE_KEYS.savedPasswords, data);
    openGenerator();
  },
);

it("names the browser as the save destination and persists only after that action", () => {
  openGenerator();
  expect(localStorage.getItem(STORAGE_KEYS.savedPasswords)).toBeNull();
  fireEvent.click(
    screen.getByRole("button", { name: /save to this browser/i }),
  );
  expect(
    JSON.parse(localStorage.getItem(STORAGE_KEYS.savedPasswords)!),
  ).toHaveLength(1);
});

const validRecord = {
  type: "Memorable",
  password: ["<b>letters</b>", "second"],
  characters: 2,
  timestamp: 1700000000000,
};

it("keeps valid records alongside malformed ones", () => {
  localStorage.setItem(
    STORAGE_KEYS.savedPasswords,
    JSON.stringify([{}, validRecord]),
  );
  openGenerator();
  expect(screen.getAllByRole("button", { name: common.delete })).toHaveLength(
    1,
  );
});

it.each(["save", "clear"])(
  "leaves stored records intact and reports a failed %s",
  (action) => {
    const records = JSON.stringify([validRecord]);
    localStorage.setItem(STORAGE_KEYS.savedPasswords, records);
    openGenerator();
    const blocked = () => {
      throw new DOMException("Full", "QuotaExceededError");
    };
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(blocked);
    vi.mocked(showToast).mockClear();
    fireEvent.click(
      screen.getByRole("button", {
        name:
          action === "clear" ? /clear all/i : /bookmark|save to this browser/i,
      }),
    );
    expect(localStorage.getItem(STORAGE_KEYS.savedPasswords)).toBe(records);
    const notices = vi.mocked(showToast).mock.calls;
    expect(
      notices.some(
        ([message, kind]) => kind === "danger" && message !== common.cleared,
      ),
    ).toBe(true);
    expect(
      notices.some(
        ([message, kind]) => kind === "success" || message === common.cleared,
      ),
    ).toBe(false);
  },
);

it("displays markup characters from a saved record literally", () => {
  localStorage.setItem(
    STORAGE_KEYS.savedPasswords,
    JSON.stringify([validRecord]),
  );
  openGenerator();
  const toggles = screen.getAllByRole("button", {
    name: password.showPassword,
  });
  fireEvent.click(toggles[0]);
  expect(document.body).toHaveTextContent("<b>letters</b>-second");
});
