import { useState, useEffect } from "react";
import { loadPdf, readPage } from "../lib/pdf.js";

export function usePdf(file) {
  const [state, setState] = useState({ pdf: null, error: "" });
  useEffect(() => {
    const controller = new AbortController();
    loadPdf(file, controller.signal)
      .then((pdf) => {
        if (!controller.signal.aborted) setState({ pdf, error: "" });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({
            pdf: null,
            error:
              error.name === "PasswordException"
                ? "PDF защищён паролем. Выберите копию без пароля."
                : "Не удалось открыть PDF. Проверьте файл.",
          });
      });
    return () => controller.abort();
  }, [file]);
  return state;
}

export function usePdfPage(pdf, number) {
  const [state, setState] = useState({ data: null, error: "" });
  useEffect(() => {
    if (!pdf) return;
    let current = true;
    readPage(pdf, number)
      .then((data) => {
        if (current) setState({ data, error: "" });
      })
      .catch(() => {
        if (current)
          setState({ data: null, error: "Не удалось прочитать страницу." });
      });
    return () => {
      current = false;
    };
  }, [pdf, number]);
  return state;
}
