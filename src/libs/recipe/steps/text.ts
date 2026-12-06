import { camelCase, pascalCase, snakeCase, kebabCase } from "change-case";
import type { RecipeStepDef } from "../types";

export const textSteps: RecipeStepDef[] = [
  {
    id: "text-camel",
    name: "camelCase",
    category: "text",
    icon: "🔤",
    description: "Convert text to camelCase",
    inputType: "text",
    outputType: "text",
    parameters: [],
    async execute(input: string) {
      return { ok: true as const, output: camelCase(input) };
    },
  },
  {
    id: "text-pascal",
    name: "PascalCase",
    category: "text",
    icon: "🔤",
    description: "Convert text to PascalCase",
    inputType: "text",
    outputType: "text",
    parameters: [],
    async execute(input: string) {
      return { ok: true as const, output: pascalCase(input) };
    },
  },
  {
    id: "text-snake",
    name: "snake_case",
    category: "text",
    icon: "🔤",
    description: "Convert text to snake_case",
    inputType: "text",
    outputType: "text",
    parameters: [],
    async execute(input: string) {
      return { ok: true as const, output: snakeCase(input) };
    },
  },
  {
    id: "text-kebab",
    name: "kebab-case",
    category: "text",
    icon: "🔤",
    description: "Convert text to kebab-case",
    inputType: "text",
    outputType: "text",
    parameters: [],
    async execute(input: string) {
      return { ok: true as const, output: kebabCase(input) };
    },
  },
  {
    id: "text-upper",
    name: "UPPERCASE",
    category: "text",
    icon: "⬆️",
    description: "Convert text to uppercase",
    inputType: "text",
    outputType: "text",
    parameters: [],
    async execute(input: string) {
      return { ok: true as const, output: input.toUpperCase() };
    },
  },
  {
    id: "text-lower",
    name: "lowercase",
    category: "text",
    icon: "⬇️",
    description: "Convert text to lowercase",
    inputType: "text",
    outputType: "text",
    parameters: [],
    async execute(input: string) {
      return { ok: true as const, output: input.toLowerCase() };
    },
  },
  {
    id: "regex-replace",
    name: "Regex Replace",
    category: "text",
    icon: "🔄",
    description: "Replace text using regex",
    inputType: "text",
    outputType: "text",
    parameters: [
      {
        id: "pattern",
        type: "text",
        label: "pattern",
        defaultValue: "",
        placeholder: "regexPattern",
      },
      {
        id: "replacement",
        type: "text",
        label: "replacement",
        defaultValue: "",
        placeholder: "replacementString",
      },
      {
        id: "flags",
        type: "text",
        label: "flags",
        defaultValue: "g",
        placeholder: "regexFlags",
      },
    ],
    async execute(input: string, params: Record<string, string>) {
      const pattern = params.pattern || "";
      if (!pattern) return { ok: false as const, error: "patternRequired" };
      try {
        const re = new RegExp(pattern, params.flags || "g");
        return { ok: true as const, output: input.replace(re, params.replacement || "") };
      } catch (e) {
        return { ok: false as const, error: String(e) };
      }
    },
  },
];
