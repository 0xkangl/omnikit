// @vitest-environment jsdom
import { createElement, type ReactNode } from "react";
import { act, render, fireEvent, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { generateKeyPair, type SshKeyResult } from "../main";
import SshKeyPage from "@/features/sshkey/sshkey-page";

vi.mock("use-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("../../../components/layout", () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("../../../components/related-tools", () => ({ default: () => null }));
vi.mock("../../../components/privacy-banner", () => ({ default: () => null }));
vi.mock("../../../components/description-section", () => ({
  default: () => null,
}));
vi.mock("../../../components/ui/tabs", () => ({
  NeonTabs: ({ tabs }: { tabs: { content: ReactNode }[] }) => tabs[0].content,
}));
vi.mock("../main", () => ({
  generateKeyPair: vi.fn(async () => ({
    publicKey: "ssh-ed25519 example",
    privateKey: "example",
    keyType: "ED25519 256",
  })),
}));

it("keeps generated key filenames when the next key type changes", async () => {
  const filenames: string[] = [];
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    filenames.push(this.download);
  });
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL() {
        return "blob:test";
      }
      static revokeObjectURL() {}
    },
  );
  const view = render(createElement(SshKeyPage));
  try {
    fireEvent.click(screen.getByRole("button", { name: "generate" }));
    const privateKey = await screen.findByRole("button", {
      name: "downloadPrivate",
    });
    fireEvent.click(screen.getByRole("button", { name: "RSA" }));
    expect(
      screen.getByText("ssh-copy-id").parentElement?.textContent,
    ).toContain("ssh-copy-id -i id_ed25519.pub user@host");
    fireEvent.click(privateKey);
    fireEvent.click(screen.getByRole("button", { name: "downloadPublic" }));
    expect(filenames).toEqual(["id_ed25519", "id_ed25519.pub"]);
  } finally {
    view.unmount();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});

it("keeps private key material cleared when pending generation finishes", async () => {
  let finish!: (result: SshKeyResult) => void;
  const pending = new Promise<SshKeyResult>((resolve) => {
    finish = resolve;
  });
  vi.mocked(generateKeyPair).mockReturnValueOnce(pending);
  const view = render(createElement(SshKeyPage));
  try {
    fireEvent.change(screen.getByRole("textbox", { name: "comment" }), {
      target: { value: "temporary" },
    });
    fireEvent.click(screen.getByRole("button", { name: "generate" }));
    fireEvent.click(screen.getByRole("button", { name: "clear" }));
    await act(async () => {
      finish({
        publicKey: "ssh-rsa test",
        privateKey: "discarded",
        keyType: "RSA",
        comment: "temporary",
        fingerprintMd5: "",
        fingerprintSha256: "",
        randomart: "",
      });
      await pending;
    });
    expect(
      screen.queryByRole("button", { name: "downloadPrivate" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue("discarded")).not.toBeInTheDocument();
  } finally {
    view.unmount();
  }
});
