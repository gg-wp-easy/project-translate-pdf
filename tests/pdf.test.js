import { readFile } from "node:fs/promises";
import { it, expect, vi } from "vitest";
import { readPage } from "../src/lib/pdf.js";

it("извлекает текст трёх страниц настоящего PDF", async () => {
  // PDF.js initializes a canvas transform at import. Text extraction never draws.
  vi.stubGlobal("DOMMatrix", class {});
  // Node 24 lacks the browser TypedArray hex encoder used by this build.
  const needsHex = !Uint8Array.prototype.toHex;
  if (needsHex)
    Object.defineProperty(Uint8Array.prototype, "toHex", {
      configurable: true,
      value() {
        return Buffer.from(this).toString("hex");
      },
    });
  let pdf;
  try {
    const { getDocument, GlobalWorkerOptions } =
      await import("../public/vendor/pdfjs/pdf.mjs");
    GlobalWorkerOptions.workerSrc = new URL(
      "../public/vendor/pdfjs/pdf.worker.mjs",
      import.meta.url,
    ).href;
    const bytes = await readFile(
      new URL("../public/assets/Saturn_Field_Notes.pdf", import.meta.url),
    );
    pdf = await getDocument({
      data: new Uint8Array(bytes),
      useSystemFonts: true,
    }).promise;
    expect(pdf.numPages).toBe(3);
    for (const [index, title] of [
      "The Rings of Saturn",
      "Ice and Dust",
      "Watching the Rings",
    ].entries())
      expect((await readPage(pdf, index + 1)).text).toContain(title);
  } finally {
    await pdf?.destroy();
    if (needsHex) delete Uint8Array.prototype.toHex;
    vi.unstubAllGlobals();
  }
});
