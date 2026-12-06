import type { DataType, RecipeStepInstance } from "./types";

export interface RecipeExample {
  id: string;
  input: string;
  inputType: DataType;
  steps: RecipeStepInstance[];
}

export const RECIPE_EXAMPLES: RecipeExample[] = [
  {
    id: "encode-hash",
    input: "Hello, OmniKit!",
    inputType: "text",
    steps: [
      { stepId: "base64-encode", params: {}, enabled: true },
      { stepId: "hash-sha256", params: {}, enabled: true },
    ],
  },
];
