/**
 * Recursively unflatten a dot-notation object back into a nested structure.
 * Inverse of flatten.ts — mirrors its rules for round-trip fidelity.
 */
function tryParseSemicolonArray(value: string): unknown[] | null {
  if (!value.includes(";")) return null;
  const segments = value.split(";");
  const parsed: unknown[] = [];
  for (const seg of segments) {
    const trimmed = seg.trim();
    if (trimmed === "") return null;
    if (trimmed === "true") {
      parsed.push(true);
      continue;
    }
    if (trimmed === "false") {
      parsed.push(false);
      continue;
    }
    if (trimmed === "null") {
      parsed.push(null);
      continue;
    }
    const num = Number(trimmed);
    if (!isNaN(num) && trimmed !== "") {
      parsed.push(num);
      continue;
    }
    parsed.push(trimmed);
  }
  return parsed;
}

type FieldNode = { children: Map<string, FieldNode>; value?: unknown };

function restore(node: FieldNode, inferTypes: boolean): unknown {
  if (node.children.size === 0) {
    return inferTypes && typeof node.value === "string"
      ? (tryParseSemicolonArray(node.value) ?? node.value)
      : node.value;
  }

  const fields = Array.from(node.children, ([key, child]) => [key, restore(child, inferTypes)] as const);
  // Only contiguous, canonical indexes can have come from flattening an array.
  if (fields.every(([key]) => /^(0|[1-9]\d*)$/.test(key) && Number(key) < fields.length)) {
    const values: unknown[] = [];
    for (const [index, value] of fields) values[Number(index)] = value;
    return values;
  }
  return Object.fromEntries(fields);
}

export function unflatten(obj: Record<string, unknown>, inferTypes = true): Record<string, unknown> {
  const root: FieldNode = { children: new Map() };
  for (const [key, value] of Object.entries(obj)) {
    let node = root;
    for (const segment of key.split(".")) {
      if (Object.hasOwn(node, "value")) throw new Error("Conflicting nested field: " + key);
      let child = node.children.get(segment);
      if (!child) {
        child = { children: new Map() };
        node.children.set(segment, child);
      }
      node = child;
    }
    if (node.children.size > 0) throw new Error("Conflicting nested field: " + key);
    node.value = value;
  }
  return Object.fromEntries(Array.from(root.children, ([key, node]) => [key, restore(node, inferTypes)]));
}
