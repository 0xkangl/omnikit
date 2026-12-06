// Maximum size of a user-uploaded text file (bytes).
// Shared by the Diff and Markdown tools.
export const MAX_FILE_BYTES = 5 * 1024 * 1024;

export function exceedsTextByteLimit(text: string, maxBytes: number): boolean {
  if (text.length > maxBytes) return true;
  // A UTF-16 code unit uses at most three UTF-8 bytes, including unpaired surrogates.
  return text.length * 3 > maxBytes && new TextEncoder().encode(text).length > maxBytes;
}
