export const languages = {
  ru: "Русский",
  en: "Английский",
  de: "Немецкий",
  fr: "Французский",
  es: "Испанский",
  it: "Итальянский",
  pt: "Португальский",
  uk: "Украинский",
  zh: "Китайский",
  ja: "Японский",
};

// Keep each request bounded, including unusually long pages without whitespace.
export function splitPage(text, limit = 4200) {
  const chunks = [];
  let rest = text.trim();
  while (rest.length > limit) {
    const head = rest.slice(0, limit);
    const breaks = [...head.matchAll(/\n\s*\n|(?<=[.!?。！？])\s+|\s+/gu)];
    const last = breaks.at(-1);
    let end =
      last && last.index > limit / 2 ? last.index + last[0].length : limit;
    if (/[\uD800-\uDBFF]/.test(rest[end - 1])) end--;
    chunks.push(rest.slice(0, end).trim());
    rest = rest.slice(end).trimStart();
  }
  if (rest) chunks.push(rest);
  return chunks;
}

export const defaultModels = {
  openai: "gpt-4.1-mini",
  gemini: "gemini-3.5-flash",
};
