import { readFileSync } from 'fs';
import * as path from 'path';
import * as YAML from 'yaml';

interface PromptYamlStructure {
  name: string;
  version: string;
  description: string;
  content: string;
}

export const loadPromptFromYamlSync = (
  filePath: string,
  variables?: Record<string, string | number | boolean>,
): string => {

  const rawYaml = readFileSync(filePath, 'utf-8');

  const parsedData = YAML.parse(rawYaml) as PromptYamlStructure;
  let promptTemplate = parsedData.content;

  if (variables){
    for (const [key, value] of Object.entries(variables)) {
      if (value !== undefined) {
        const placeholder = `{${key}}`;
        promptTemplate = promptTemplate.split(placeholder).join(String(value));
      }
    }
  }

  return promptTemplate;
};