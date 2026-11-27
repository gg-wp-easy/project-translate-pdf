// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { it, expect, vi } from "vitest";
import { App } from "../src/App.jsx";
import { readPage } from "../src/lib/pdf.js";

vi.mock("../src/lib/pdf.js", () => ({
  loadPdf: vi.fn(async () => ({ numPages: 2 })),
  readPage: vi.fn(async (pdf, n) => ({
    page: {
      getViewport: () => ({ width: 500, height: 600 }),
      render: () => ({ promise: Promise.resolve(), cancel: () => {} }),
      cleanup: () => {},
    },
    text: "Page " + n,
  })),
}));
it("переводит по нажатию, меняет страницы и возвращает перевод из памяти", async () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({});
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const fetch = vi.fn(async () =>
    Response.json({ text: "Перевод первой страницы" }),
  );
  vi.stubGlobal("fetch", fetch);
  const click = async (button) =>
    act(async () => {
      button.click();
    });
  try {
    await act(async () => {
      root.render(<App />);
    });
    expect(host.querySelector("h1").textContent).toBe("Переводчик PDF");
    expect(fetch).not.toHaveBeenCalled();
    await click(host.querySelector(".primary"));
    expect(host.querySelector("article").textContent).toBe(
      "Перевод первой страницы",
    );
    expect(JSON.parse(fetch.mock.calls[0][1].body).text).toBe("Page 1");
    await click(host.querySelector('[aria-label="Следующая страница"]'));
    expect(readPage.mock.lastCall[1]).toBe(2);
    expect(host.querySelector("article")).toBeNull();
    await click(host.querySelector('[aria-label="Предыдущая страница"]'));
    expect(host.querySelector("article").textContent).toBe(
      "Перевод первой страницы",
    );
    expect(fetch).toHaveBeenCalledOnce();
    const file = new File(["mock binary"], "новый.pdf", {
      type: "application/pdf",
    });
    const input = host.querySelector("input[type=file]");
    Object.defineProperty(input, "files", { value: [file] });
    await act(async () => {
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(host.querySelector(".doc-title").textContent).toBe(file.name);
    expect(host.querySelector("article")).toBeNull();
  } finally {
    await act(async () => {
      root.unmount();
    });
    host.remove();
    vi.unstubAllGlobals();
  }
});
