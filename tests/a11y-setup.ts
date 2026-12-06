import "@testing-library/jest-dom/vitest";

declare module "vitest" {
  interface Matchers<R> {
    toHaveNoViolations(): R;
  }
}
