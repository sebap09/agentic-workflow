export interface ParsedMessage {
  title: string;
  body: string;
}

export function extractTitleAndBody(rawText: string): ParsedMessage {
  const normalized = rawText.replace(/\r\n/g, "\n").trim();

  // Matches "Temat: <title>" at the start, followed by one or more blank lines and the body
  const match = normalized.match(/^Temat:\s*(.+?)\n\s*\n([\s\S]*)$/);

  if (match) {
    const [, rawTitle = "", rawBody = ""] = match;
    return {
      title: rawTitle.trim(),
      body: rawBody.trim(),
    };
  }

  // Fallback if there is no blank line or "Temat:" prefix
  const lines = normalized.split("\n");
  if (lines[0]?.startsWith("Temat:")) {
    return {
      title: lines[0].replace(/^Temat:\s*/, "").trim(),
      body: lines.slice(1).join("\n").trim(),
    };
  }

  return {
    title: "",
    body: normalized,
  };
}