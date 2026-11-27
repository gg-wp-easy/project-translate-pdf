import { extractText } from "./pdfText.js";
const vendor = "/vendor/pdfjs/";
let library;

export async function loadPdf(file, signal) {
  library ??= import(/* @vite-ignore */ vendor + "pdf.mjs");
  const { getDocument, GlobalWorkerOptions } = await library;
  GlobalWorkerOptions.workerSrc = vendor + "pdf.worker.mjs";
  const data = file ? new Uint8Array(await file.arrayBuffer()) : undefined;
  signal.throwIfAborted();
  const task = getDocument({
    ...(file ? { data } : { url: "/assets/Saturn_Field_Notes.pdf" }),
    cMapUrl: vendor + "cmaps/",
    cMapPacked: true,
    standardFontDataUrl: vendor + "standard_fonts/",
    wasmUrl: vendor + "wasm/",
    iccUrl: vendor + "iccs/",
    isEvalSupported: false,
  });
  const dispose = () => {
    void task.destroy().catch(() => {});
  };
  signal.addEventListener("abort", dispose, { once: true });
  return task.promise;
}

export async function readPage(pdf, number) {
  const page = await pdf.getPage(number);
  const { items } = await page.getTextContent();
  return { page, text: extractText(items) };
}
