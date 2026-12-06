declare module "jest-axe" {
  type AxeResults = Record<string, unknown>;
  export function axe(container: Element, options?: Record<string, unknown>): Promise<AxeResults>;
  export const toHaveNoViolations: Parameters<typeof import("vitest").expect.extend>[0];
}
