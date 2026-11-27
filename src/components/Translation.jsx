import { useEffect, useRef, useState } from "react";
import { Languages, Globe, ChevronDown, Cpu, Sparkles } from "lucide-react";
import { languages } from "../../shared/translation.js";
import { Options, providers } from "./Settings.jsx";
import { exampleTranslation } from "../lib/example.js";
import { translatePage } from "../lib/translate.js";

export function Translation({
  data,
  number,
  demo,
  settings,
  onProvider,
  target,
  onTarget,
  cache,
  cacheKey,
}) {
  const [result, setResult] = useState(() => cache.get(cacheKey));
  const [example, setExample] = useState("");
  const [progress, setProgress] = useState("");
  const [message, setMessage] = useState("");
  const request = useRef(null);
  useEffect(() => () => request.current?.abort(), []);
  function store(text) {
    cache.set(cacheKey, text);
    setResult(text);
  }
  async function translate() {
    if (request.current || !data?.text) return;
    const controller = new AbortController();
    request.current = controller;
    setExample("");
    setMessage("");
    setProgress("Переводим страницу…");
    try {
      const text = await translatePage({
        text: data.text,
        provider: settings.provider,
        model: settings.models[settings.provider],
        source: settings.source,
        target,
        signal: controller.signal,
        onProgress: (s) => {
          if (!controller.signal.aborted) setProgress(s);
        },
      });
      if (!controller.signal.aborted) store(text);
    } catch (error) {
      if (!controller.signal.aborted) setMessage(error.message);
    } finally {
      if (!controller.signal.aborted) setProgress("");
      request.current = null;
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(result);
      setMessage("Перевод скопирован.");
    } catch {
      setMessage("Выделите перевод и скопируйте его вручную.");
    }
  }
  const noText = data && !data.text;
  return (
    <section className="panel result">
      <div className="panel-head">
        <div className="panel-title">
          <span className="iconbox accent">
            <Languages />
          </span>
          <h2>Перевод</h2>
        </div>
        <label className="select-wrap lang">
          <Globe />
          <select
            aria-label="Язык перевода"
            value={target}
            onChange={(e) => onTarget(e.target.value)}
          >
            <Options items={languages} />
          </select>
          <ChevronDown />
        </label>
      </div>
      <div className="result-body">
        {result || example ? (
          <article id="translation">{result || example}</article>
        ) : (
          <div className="empty">
            <div className="letter-art" aria-hidden="true">
              <span className="letter back">A</span>
              <span className="letter front">文</span>
            </div>
            <h3>
              {noText
                ? "На странице нет текста"
                : progress
                  ? "Идёт перевод"
                  : "Здесь появится перевод"}
            </h3>
            <p role="status">
              {noText
                ? "Для скана требуется распознавание текста (OCR)."
                : progress ||
                  "Переведите выбранную страницу, чтобы прочитать её на своём языке."}
            </p>
            {demo && target === "ru" && data?.text && !progress && (
              <button
                className="sample-button"
                onClick={() => {
                  setExample(
                    "Пример перевода\n\n" + exampleTranslation(number),
                  );
                  setMessage("");
                }}
              >
                Посмотреть пример без API
              </button>
            )}
          </div>
        )}
      </div>
      {message && (
        <p className="feedback" role="status">
          {message}
        </p>
      )}
      <div className="actionbar">
        <label className="select-wrap engine">
          <Cpu />
          <select
            aria-label="Сервис перевода"
            value={settings.provider}
            onChange={(e) => onProvider(e.target.value)}
          >
            <Options items={providers} />
          </select>
          <ChevronDown />
        </label>
        <button
          className="primary"
          disabled={!data?.text || !!progress}
          onClick={result ? copy : translate}
        >
          <Sparkles />
          {progress
            ? "Переводим…"
            : result
              ? "Скопировать перевод"
              : "Перевести страницу"}
        </button>
      </div>
    </section>
  );
}
