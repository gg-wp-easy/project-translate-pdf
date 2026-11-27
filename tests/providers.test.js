import { afterEach, describe, expect, it, vi } from "vitest";
import { cloudTranslation } from "../server/providers.js";
import { translatePage } from "../src/lib/translate.js";
import { splitPage } from "../shared/translation.js";
import { extractText } from "../src/lib/pdfText.js";

const params = {
  provider: "openai",
  model: "gpt-4.1-mini",
  target: "ru",
  text: "Hello!",
};
const env = { OPENAI_API_KEY: "test-only", GEMINI_API_KEY: "test-only" };
afterEach(() => vi.unstubAllGlobals());
describe("облачный сервис", () => {
  it.each(["openai", "gemini"])(
    "переводит текст через %s",
    async (provider) => {
      const payload =
        provider === "openai"
          ? {
              output: [{ content: [{ type: "output_text", text: "Привет!" }] }],
            }
          : {
              candidates: [
                {
                  finishReason: "STOP",
                  content: {
                    parts: [
                      { thought: true, text: "hidden" },
                      { text: "Привет!" },
                    ],
                  },
                },
              ],
            };
      const spy = vi.fn(async () => Response.json(payload));
      vi.stubGlobal("fetch", spy);
      expect(await cloudTranslation({ ...params, provider }, env)).toBe(
        "Привет!",
      );
      const [url, options] = spy.mock.calls[0];
      expect(new URL(url).hostname).toBe(
        provider === "openai"
          ? "api.openai.com"
          : "generativelanguage.googleapis.com",
      );
      expect(options.body).toContain("Hello!");
      expect(options.body).not.toContain("test-only");
    },
  );
  it.each([401, 403, 404, 429])("передаёт статус %i", async (status) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("", { status })),
    );
    await expect(cloudTranslation(params, env)).rejects.toMatchObject({
      status,
    });
  });
  it("объясняет отсутствие конфигурации до запроса", async () => {
    const spy = vi.fn();
    vi.stubGlobal("fetch", spy);
    await expect(cloudTranslation(params, {})).rejects.toThrow(
      "OPENAI_API_KEY",
    );
    expect(spy).not.toHaveBeenCalled();
  });
  it("отклоняет неполный ответ", async () => {
    vi.stubGlobal("fetch", async () => Response.json({ status: "incomplete" }));
    await expect(cloudTranslation(params, env)).rejects.toThrow(
      "незавершённый",
    );
  });
});
it("делит длинную страницу без потери символов", () => {
  const text = "🪐".repeat(5000);
  const chunks = splitPage(text, 101);
  expect(chunks.join("")).toBe(text);
  expect(chunks.every((c) => c.length <= 101 && c.isWellFormed())).toBe(true);
});
it("отправляет фрагменты страницы по очереди", async () => {
  const spy = vi.fn(async () => Response.json({ text: "абзац" }));
  vi.stubGlobal("fetch", spy);
  const value = await translatePage({
    ...params,
    text: "word ".repeat(1000),
    signal: new AbortController().signal,
    onProgress: () => {},
  });
  expect(spy).toHaveBeenCalledTimes(2);
  expect(value).toBe("абзац\n\nабзац");
});
it("закрывает локальную модель после ошибки без облачного запроса", async () => {
  const destroy = vi.fn(),
    fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  vi.stubGlobal("Translator", {
    availability: async () => "available",
    create: async () => ({
      destroy,
      translate: async () => {
        throw Error("model");
      },
    }),
  });
  await expect(
    translatePage({
      ...params,
      provider: "local",
      source: "en",
      signal: new AbortController().signal,
      onProgress: () => {},
    }),
  ).rejects.toThrow("model");
  expect(destroy).toHaveBeenCalledOnce();
  expect(fetch).not.toHaveBeenCalled();
});
it("сохраняет разрывы абзацев PDF", () => {
  const item = (str, y) => ({
    str,
    width: 4,
    height: 10,
    hasEOL: true,
    transform: [1, 0, 0, 1, 12, y],
  });
  expect(extractText([item("First", 50), item("Second", 25)])).toBe(
    "First\n\nSecond",
  );
});
