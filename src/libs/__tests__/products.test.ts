import { describe, expect, it } from "vitest";
import { PRODUCTS, searchProducts } from "../products";

const sqlite = "https://sqlite.omnikit.run/";
const preflight = "https://preflight.omnikit.run/";
const tabs = "https://tabstation.omnikit.run/";

describe("product navigation", () => {
  it("lists each public destination once in menu order", () => {
    expect(PRODUCTS.map((product) => product.href)).toEqual([
      "https://omnikit.run/",
      sqlite,
      preflight,
      tabs,
    ]);
  });

  it.each(["", "   "])(
    "lists only other products for a blank query %j",
    (query) => {
      expect(searchProducts(query).map((product) => product.href)).toEqual([
        sqlite,
        preflight,
        tabs,
      ]);
    },
  );

  it.each([
    ["SQLite Lens", sqlite],
    [" SQL ", sqlite],
    ["database", sqlite],
    ["sqlite3", sqlite],
    ["Preflight", preflight],
    ["dns", preflight],
    ["IPv6", preflight],
    ["timezone", preflight],
    ["Tab Station", tabs],
    ["tabs", tabs],
    ["Chrome", tabs],
    ["duplicate", tabs],
    ["session", tabs],
  ])("finds one fixed destination for %j", (query, href) => {
    expect(searchProducts(query).map((product) => product.href)).toEqual([
      href,
    ]);
  });

  it("returns no products for an unknown query", () => {
    expect(searchProducts("zzzzznonexistent")).toEqual([]);
  });
});
