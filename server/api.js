import { cloudTranslation, TranslationError } from "./providers.js";
import { languages } from "../shared/translation.js";

function reply(res, status, body) {
  if (res.destroyed) return;
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(JSON.stringify(body));
}

export function translationApi(env) {
  return async (req, res, next) => {
    if (req.url?.split("?")[0] !== "/api/translate") return next();
    const disconnected = new AbortController();
    res.on("close", () => disconnected.abort());
    const signal = AbortSignal.any([
      disconnected.signal,
      AbortSignal.timeout(90_000),
    ]);
    try {
      if (req.method !== "POST") throw new TranslationError(405, "Нужен POST.");
      const host = req.headers.host;
      if (
        !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host || "") ||
        (req.headers.origin &&
          req.headers.origin !== "http://" + host &&
          req.headers.origin !== "https://" + host)
      )
        throw new TranslationError(
          403,
          "Сервер принимает запросы только с локального сайта.",
        );
      if (req.headers["content-type"]?.split(";")[0] !== "application/json")
        throw new TranslationError(415, "Нужен JSON.");
      const buffers = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 32768)
          throw new TranslationError(413, "Слишком большой фрагмент.");
        buffers.push(chunk);
      }
      let body;
      try {
        body = JSON.parse(Buffer.concat(buffers).toString("utf8"));
      } catch {
        throw new TranslationError(400, "Некорректный JSON.");
      }
      const { provider, model, target, text } = body || {};
      if (
        !["openai", "gemini"].includes(provider) ||
        !Object.hasOwn(languages, target) ||
        typeof model !== "string" ||
        !/^[a-zA-Z0-9][\w.-]{0,127}$/.test(model) ||
        typeof text !== "string" ||
        !text.trim() ||
        text.length > 4200
      )
        throw new TranslationError(400, "Проверьте параметры перевода.");
      reply(res, 200, {
        text: await cloudTranslation(
          { provider, model, target, text },
          env,
          signal,
        ),
      });
    } catch (error) {
      if (!disconnected.signal.aborted)
        reply(res, error.status || (signal.aborted ? 504 : 502), {
          error: error.status
            ? error.message
            : signal.aborted
              ? "Истекло время ожидания."
              : "Не удалось обработать ответ сервиса.",
        });
    }
  };
}
