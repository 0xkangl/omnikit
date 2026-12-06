import { useState, useEffect, useRef } from "react";
import { useTranslations } from "use-intl";
import Layout from "../../components/layout";
import GlobalInput from "../../components/recipe/global-input";
import Pipeline from "../../components/recipe/pipeline";
import RecipePanel from "../../components/recipe/recipe-panel";
import DescriptionSection from "../../components/description-section";
import PrivacyBanner from "../../components/privacy-banner";
import type { DataType, RecipeStepInstance } from "../../libs/recipe/types";
import type { RecipeExample } from "../../libs/recipe/examples";
import { STEP_REGISTRY } from "../../libs/recipe/registry";
import {
  executePipeline,
  getPipelineInputType,
  type PipelineResult,
} from "../../libs/recipe/engine";
import { consumeDraft } from "../../libs/recipe/storage";
import "../../libs/recipe/steps/index";

function loadDraft(): { input: string; inputType: DataType; steps: RecipeStepInstance[] } | null {
  const draft = consumeDraft();
  if (draft) {
    const def = STEP_REGISTRY.get(draft.stepId);
    if (def) {
      const input = draft.input ?? "";
      const inputType = def.inputType;
      return {
        input,
        inputType,
        steps: [
          {
            stepId: draft.stepId,
            params: {
              ...Object.fromEntries(def.parameters.map((p) => [p.id, p.defaultValue])),
              ...draft.params,
            },
            enabled: true,
          },
        ],
      };
    }
  }
  return null;
}

export default function RecipePage() {
  const t = useTranslations("tools");
  const [input, setInput] = useState("");
  const [inputDataType, setInputDataType] = useState<DataType>("text");
  const [steps, setSteps] = useState<RecipeStepInstance[]>([]);
  const [pipelineResult, setPipelineResult] = useState<PipelineResult>({
    steps: [],
    finalOutput: null,
    finalOutputType: null,
    errorStepIndex: null,
    cacheKeys: [],
  });
  const [isLoading, setIsLoading] = useState(false);
  const pipelineResultRef = useRef<PipelineResult>({
    steps: [],
    finalOutput: null,
    finalOutputType: null,
    errorStepIndex: null,
    cacheKeys: [],
  });

  useEffect(() => {
    function onDraft() {
      const d = loadDraft();
      if (d) {
        setInput(d.input);
        setInputDataType(d.inputType);
        setSteps(d.steps);
      }
    }

    window.addEventListener("recipe:draft", onDraft);
    let active = true;
    queueMicrotask(() => {
      if (active) onDraft();
    });
    return () => {
      active = false;
      window.removeEventListener("recipe:draft", onDraft);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function run() {
      setIsLoading(true);
      const result = await executePipeline(
        input || null,
        inputDataType,
        steps,
        STEP_REGISTRY,
        pipelineResultRef.current
      );
      if (cancelled) return;
      setPipelineResult(result);
      pipelineResultRef.current = result;
      setIsLoading(false);
    }

    run();

    return () => {
      cancelled = true;
    };
  }, [input, inputDataType, steps]);

  function handleLoadExample(example: RecipeExample) {
    setInput(example.input);
    setInputDataType(example.inputType);
    setSteps(example.steps);
  }

  const resolvedInputType = getPipelineInputType(steps, STEP_REGISTRY);
  const inputType = input
    ? inputDataType
    : resolvedInputType === "none" && steps.length > 0
      ? inputDataType
      : resolvedInputType;

  return (
    <Layout categoryLabel={t("categories.workflows")} categorySlug="workflows">
      <div className="min-h-[calc(100vh-4rem)]">
        <div className="container mx-auto px-4 py-6 lg:py-8">
          <PrivacyBanner />
          <div className="grid grid-cols-1 lg:grid-cols-12 lg:gap-8">
            <div className="lg:col-span-5 space-y-5">
              {resolvedInputType !== "none" && (
                <GlobalInput
                  expectedType={inputType}
                  inputDataType={inputDataType}
                  value={input}
                  onChange={(val, type) => {
                    setInput(val);
                    setInputDataType(type);
                  }}
                />
              )}
              <Pipeline
                steps={steps}
                outputs={pipelineResult.steps}
                errorStepIndex={pipelineResult.errorStepIndex}
                isLoading={isLoading}
                onStepsChange={setSteps}
                onLoadExample={handleLoadExample}
              />
            </div>
            <div className="lg:col-span-7 lg:sticky lg:top-16 lg:self-start mt-5 lg:mt-0">
              <RecipePanel
                finalOutput={pipelineResult.finalOutput}
                finalOutputType={pipelineResult.finalOutputType}
                isLoading={isLoading}
                steps={steps}
                onLoadRecipe={setSteps}
                onAppendRecipe={(newSteps) => setSteps((prev) => [...prev, ...newSteps])}
              />
            </div>
          </div>
          <DescriptionSection namespace="recipe" />
        </div>
      </div>
    </Layout>
  );
}
