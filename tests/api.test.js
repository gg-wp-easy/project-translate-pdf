import { Readable } from "node:stream";
import { EventEmitter } from "node:events";
import { it, expect, vi, afterEach } from "vitest";
import { translationApi } from "../server/api.js";
afterEach(() => vi.unstubAllGlobals());
const valid = {
  provider: "openai",
  model: "gpt-4.1-mini",
  target: "ru",
  text: "Hello",
};
async function send(
  body,
  {
    origin = "http://localhost:5173",
    type = "application/json",
    method = "POST",
  } = {},
) {
  const req = Readable.from([Buffer.from(JSON.stringify(body))]);
  Object.assign(req, {
    url: "/api/translate",
    headers: { host: "localhost:5173", origin, "content-type": type },
    method,
  });
  const res = Object.assign(new EventEmitter(), {
    writeHead: vi.fn(),
    end: vi.fn(),
  });
  await translationApi({ OPENAI_API_KEY: "test-only" })(req, res, vi.fn());
  return {
    status: res.writeHead.mock.calls[0][0],
    body: JSON.parse(res.end.mock.calls[0][0]),
  };
}
it("обрабатывает запрос UI к серверу", async () => {
  vi.stubGlobal("fetch", async () =>
    Response.json({
      output: [{ content: [{ type: "output_text", text: "Привет" }] }],
    }),
  );
  expect(await send(valid)).toEqual({ status: 200, body: { text: "Привет" } });
});
it.each([
  [{ ...valid, text: "" }, {}, 400],
  [{ ...valid, target: "toString" }, {}, 400],
  [valid, { origin: "https://another.example" }, 403],
  [valid, { method: "GET" }, 405],
  [valid, { type: "text/plain" }, 415],
  [{ ...valid, text: "a".repeat(40000) }, {}, 413],
])("проверяет границы запроса %#", async (body, headers, code) => {
  const spy = vi.fn();
  vi.stubGlobal("fetch", spy);
  expect((await send(body, headers)).status).toBe(code);
  expect(spy).not.toHaveBeenCalled();
});
