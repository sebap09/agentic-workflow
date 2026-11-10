import { readFileSync } from 'fs';
 import * as path from 'path';
 import * as YAML from 'yaml';
 import { fileURLToPath } from 'url';

interface PromptYamlStructure {
  name: string;
  version: string;
  description: string;
  content: string;
}

 export const loadPromptFromYamlSync = (promptName: string, variables: Record<string, string | number | boolean>): string => {
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const filePath = path.join(__dirname, 'prompts', `${promptName}.yaml`);

    const rawYaml = readFileSync(filePath, 'utf-8');

    const parsedData = YAML.parse(rawYaml) as PromptYamlStructure;
    let promptTemplate = parsedData.content;

    for (const [key, value] of Object.entries(variables)) {
      if (value !== undefined) {
        const placeholder = `{${key}}`;
        promptTemplate = promptTemplate.replaceAll(placeholder, String(value));
      }
    }
    
    return promptTemplate;
  }