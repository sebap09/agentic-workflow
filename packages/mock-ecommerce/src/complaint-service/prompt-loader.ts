import { loadPromptFromYamlSync } from "@agentic-workflow/shared";
import { fileURLToPath } from "url";

// Resolves prompts relative to this folder, so the lookup does not depend on the working directory.
export const loadPrompt = (
  promptName: string,
  variables?: Record<string, string | number | boolean>,
): string => {
  const filePath = fileURLToPath(new URL(`./${promptName}.yaml`, import.meta.url));
  return loadPromptFromYamlSync(filePath, variables);
};
