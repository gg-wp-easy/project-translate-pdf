import { useEffect, useRef, useState } from "react";
import { BookOpen } from "lucide-react";

export function Original({ page, error }) {
  const canvas = useRef(null);
  const [renderError, setRenderError] = useState("");
  useEffect(() => {
    if (!page) return;
    const surface = canvas.current;
    const unit = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({
      scale: Math.min(
        1600 / unit.width,
        2200 / unit.height,
        Math.max(1, (surface.parentElement.clientWidth * 1.6) / unit.width),
      ),
    });
    surface.width = Math.ceil(viewport.width);
    surface.height = Math.ceil(viewport.height);
    const task = page.render({
      canvasContext: surface.getContext("2d"),
      viewport,
    });
    let active = true;
    task.promise.catch(() => {
      if (active) setRenderError("Не удалось отобразить оригинал.");
    });
    return () => {
      active = false;
      task.cancel();
      page.cleanup();
    };
  }, [page]);
  return (
    <section className="panel source">
      <div className="panel-head">
        <div className="panel-title">
          <span className="iconbox">
            <BookOpen />
          </span>
          <h2>Оригинал</h2>
        </div>
        <span className="mutedtag">PDF</span>
      </div>
      <div className="paperwrap" tabIndex="0" aria-label="Просмотр оригинала">
        {error || renderError ? (
          <p role="alert">{error || renderError}</p>
        ) : page ? (
          <div className="sheet">
            <canvas ref={canvas} aria-label="Оригинал страницы" />
          </div>
        ) : (
          <p role="status">Открываем страницу…</p>
        )}
      </div>
    </section>
  );
}
