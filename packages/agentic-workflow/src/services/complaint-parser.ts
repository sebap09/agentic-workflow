interface ParsedMessage {
  title: string;
  body: string;
}

function cleanTitle(rawTitle: string): string {
  return rawTitle
    .trim()
    .replace(/^\*{1,2}\s*|\s*\*{1,2}$/g, "")
    .trim();
}

export function extractTitleAndBody(rawText: string): ParsedMessage {
  const normalized = rawText.replace(/\r\n/g, "\n").trim();

  // Matches "Subject: <title>" (with or without **), followed by one or more blank lines and the body
  const match = normalized.match(/^(?:\*{1,2})?Subject:\s*(.+?)\n\s*\n([\s\S]*)$/);

  if (match) {
    const [, rawTitle = "", rawBody = ""] = match;
    return {
      title: cleanTitle(rawTitle),
      body: rawBody.trim(),
    };
  }

  // Fallback if there is no blank line after "Temat:"
  const lines = normalized.split("\n");
  const firstLine = lines[0]?.trim() ?? "";
  if (/^(?:\*{1,2})?Subject:/i.test(firstLine)) {
    const withoutPrefix = firstLine.replace(/^(?:\*{1,2})?Subject:\s*/i, "");
    return {
      title: cleanTitle(withoutPrefix),
      body: lines.slice(1).join("\n").trim(),
    };
  }

  return {
    title: "",
    body: normalized,
  };
}