import { useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  LockKeyhole,
  Settings2,
  Upload,
} from "lucide-react";
import { Original } from "./components/Original.jsx";
import { Translation } from "./components/Translation.jsx";
import { Settings } from "./components/Settings.jsx";
import { usePdf, usePdfPage } from "./hooks/usePdf.js";
import { defaultModels } from "../shared/translation.js";

function Page({
  pdf,
  number,
  settings,
  target,
  cache,
  demo,
  onProvider,
  onTarget,
}) {
  const { data, error } = usePdfPage(pdf, number);
  const cacheKey = JSON.stringify([
    number,
    settings.provider,
    settings.models[settings.provider],
    settings.source,
    target,
  ]);
  return (
    <div className="panels">
      <Original page={data?.page} error={error} />
      <Translation
        key={cacheKey}
        {...{
          number,
          demo,
          settings,
          onProvider,
          target,
          onTarget,
          cache,
          cacheKey,
          data,
        }}
      />
    </div>
  );
}

function Workspace({ file, settings, target, onTarget, onProvider }) {
  const { pdf, error } = usePdf(file);
  const [number, setNumber] = useState(1);
  const [cache] = useState(() => new Map());
  const count = pdf?.numPages || 0;
  const plural = { one: "страница", few: "страницы", many: "страниц" }[
    new Intl.PluralRules("ru").select(count)
  ];
  return (
    <>
      {error && (
        <p className="feedback" role="alert">
          {error}
        </p>
      )}
      <section className="documentbar" aria-label="Текущий документ">
        <div className="doc-info">
          <span className="pdf-icon">
            <FileText />
            <b>PDF</b>
          </span>
          <div className="doc-details">
            <div className="doc-title">
              {file?.name || "Saturn_Field_Notes.pdf"}
            </div>
            <div className="meta">
              {file ? "Загруженный PDF" : "Пример документа"}
              {count > 0 && ` · ${count} ${plural}`}
            </div>
          </div>
        </div>
        <div className="paging">
          <button
            aria-label="Предыдущая страница"
            disabled={!pdf || number === 1}
            onClick={() => setNumber(number - 1)}
          >
            <ChevronLeft />
          </button>
          <label>
            Стр.{" "}
            <input
              key={number}
              type="number"
              aria-label="Номер страницы"
              disabled={!pdf}
              min="1"
              max={count}
              defaultValue={number}
              style={{ width: String(count).length + 1.5 + "ch" }}
              onKeyDown={(e) => {
                if (e.key === "Enter") e.target.blur();
              }}
              onBlur={(e) => {
                const n = e.target.valueAsNumber;
                if (Number.isInteger(n) && n >= 1 && n <= count) setNumber(n);
                else e.target.value = number;
              }}
            />{" "}
            <span className="of">из {count || "…"}</span>
          </label>
          <button
            aria-label="Следующая страница"
            disabled={!pdf || number >= count}
            onClick={() => setNumber(number + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      </section>
      {!error && (
        <Page
          key={number}
          {...{ pdf, number, settings, target, cache, onProvider, onTarget }}
          demo={!file}
        />
      )}
    </>
  );
}

export function App() {
  const [document, setDocument] = useState({ file: null, revision: 0 });
  const [settings, setSettings] = useState({
    provider: "openai",
    models: defaultModels,
    source: "en",
  });
  const [target, setTarget] = useState("ru");
  const [editing, setEditing] = useState(false);
  const picker = useRef(null);
  function choose(file) {
    if (file) setDocument((old) => ({ file, revision: old.revision + 1 }));
  }
  function changeProvider(provider) {
    setSettings((old) => ({ ...old, provider }));
    if (provider === "local") setEditing(true);
  }
  return (
    <div
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        choose(event.dataTransfer.files[0]);
      }}
    >
      <header>
        <div className="top shell">
          <div className="identity">
            <img src="/assets/folio.svg" alt="" width="36" height="36" />
            <b>Folio</b>
            <span className="divider" />
            <span className="product">Студия перевода</span>
          </div>
          <button className="outline" onClick={() => setEditing(true)}>
            <Settings2 />
            Настройки API
          </button>
        </div>
      </header>
      <main className="shell">
        <section className="hero">
          <div className="hero-art" />
          <div className="hero-body">
            <div className="eyebrow">
              <span className="shortline" />
              РАБОЧЕЕ ПРОСТРАНСТВО
            </div>
            <h1>Переводчик PDF</h1>
            <p>Читайте оригинал и перевод рядом, страница за страницей.</p>
            <button className="upload" onClick={() => picker.current.click()}>
              <Upload />
              Загрузить PDF
            </button>
          </div>
        </section>
        <input
          ref={picker}
          hidden
          aria-label="Выбрать PDF"
          type="file"
          accept=".pdf,application/pdf"
          onChange={(e) => {
            choose(e.target.files[0]);
            e.target.value = "";
          }}
        />
        <Workspace
          key={document.revision}
          file={document.file}
          {...{ settings, target }}
          onProvider={changeProvider}
          onTarget={setTarget}
        />
        <footer>
          <LockKeyhole />
          PDF остаётся на устройстве. В облачный сервис отправляется только
          текст выбранной страницы.
        </footer>
      </main>
      {editing && (
        <Settings
          settings={settings}
          onClose={() => setEditing(false)}
          onApply={(value) => {
            setSettings(value);
            setEditing(false);
          }}
        />
      )}
    </div>
  );
}
