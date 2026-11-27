import { splitPage } from "../../shared/translation.js";

export async function translatePage({
  text,
  provider,
  model,
  source,
  target,
  signal,
  onProgress,
}) {
  if (provider === "local" && source === target) return text;
  const chunks = splitPage(text, provider === "local" ? 1600 : 4200);
  let local;
  const translated = [];
  try {
    if (provider === "local") {
      const Translator = globalThis.Translator;
      if (!Translator)
        throw new Error(
          "Этот браузер не поддерживает локальный перевод. Выберите облачный сервис или настольный Chrome.",
        );
      const options = { sourceLanguage: source, targetLanguage: target };
      const available = await Translator.availability(options);
      if (available === "unavailable")
        throw new Error("Эта языковая пара недоступна на устройстве.");
      if (available !== "available") onProgress("Загрузка языкового пакета…");
      local = await Translator.create({
        ...options,
        signal,
        monitor(m) {
          m.addEventListener("downloadprogress", (e) =>
            onProgress(
              `Загрузка языкового пакета: ${Math.round(e.loaded * 100)} %`,
            ),
          );
        },
      });
    }
    for (const [i, chunk] of chunks.entries()) {
      signal.throwIfAborted();
      onProgress(
        chunks.length === 1
          ? "Переводим страницу…"
          : `Переводим фрагмент ${i + 1} из ${chunks.length}…`,
      );
      if (local) {
        translated.push(await local.translate(chunk, { signal }));
        continue;
      }
      const response = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider, model, target, text: chunk }),
        signal,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Ошибка перевода.");
      translated.push(data.text);
    }
    return translated.join("\n\n");
  } finally {
    local?.destroy();
  }
}
