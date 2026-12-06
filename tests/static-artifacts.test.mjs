import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

test("static release satisfies the route, content, asset and discovery contracts", () => {
  const checker = fileURLToPath(new URL("./check-artifacts.py", import.meta.url));
  execFileSync("python3", [checker], { stdio: "inherit" });
});
