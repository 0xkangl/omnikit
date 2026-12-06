// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import CryptoJS from "crypto-js";
import { createElement, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import CipherPage from "@/features/cipher/cipher-page";

vi.mock("use-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("../../components/layout", () => ({
  default: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("../../components/description-section", () => ({ default: () => null }));
vi.mock("../../components/privacy-banner", () => ({ default: () => null }));
vi.mock("../../components/related-tools", () => ({ default: () => null }));
vi.mock("../toast", () => ({ showToast: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderCipher() {
  render(createElement(CipherPage));
  return {
    plaintext: screen.getByPlaceholderText<HTMLTextAreaElement>("plaintextPlaceholder"),
    passphrase: screen.getByPlaceholderText<HTMLTextAreaElement>("passphrasePlaceholder"),
    ciphertext: screen.getByPlaceholderText<HTMLTextAreaElement>("ciphertextOutput"),
  };
}

describe("Cipher passphrase whitespace", () => {
  it.each(["  secret ", " \t "])(
    "uses %j verbatim for encryption, copy, and default decryption",
    (value) => {
      const writeText = vi.fn();
      vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
      const { plaintext, passphrase, ciphertext } = renderCipher();
      fireEvent.change(plaintext, { target: { value: "example" } });
      fireEvent.change(passphrase, { target: { value } });
      fireEvent.click(screen.getByRole("button", { name: "encrypted" }));
      expect(passphrase.value).toBe(value);
      expect(CryptoJS.AES.decrypt(ciphertext.value, value).toString(CryptoJS.enc.Utf8)).toBe(
        "example"
      );
      fireEvent.click(
        within(passphrase.parentElement!.parentElement!).getByRole("button", { name: "copy" })
      );
      expect(writeText).toHaveBeenCalledWith(value);

      fireEvent.change(plaintext, { target: { value: "" } });
      fireEvent.click(screen.getByRole("button", { name: "decrypted" }));
      expect(plaintext.value).toBe("example");
    }
  );

  it("can decrypt legacy ciphertext without editing the entered passphrase", () => {
    const { plaintext, passphrase, ciphertext } = renderCipher();
    const value = "  old secret  ";
    fireEvent.change(passphrase, { target: { value } });
    fireEvent.change(ciphertext, {
      target: { value: CryptoJS.AES.encrypt("legacy", value.trim()).toString() },
    });
    const legacy = screen.getByRole<HTMLInputElement>("checkbox", { name: "legacyPassphraseTrim" });
    expect(legacy.checked).toBe(false);
    fireEvent.click(legacy);
    fireEvent.click(screen.getByRole("button", { name: "decrypted" }));
    expect(plaintext.value).toBe("legacy");
    expect(passphrase.value).toBe(value);

    fireEvent.click(screen.getByRole("button", { name: "encrypted" }));
    expect(CryptoJS.AES.decrypt(ciphertext.value, value).toString(CryptoJS.enc.Utf8)).toBe(
      "legacy"
    );
  });
});
