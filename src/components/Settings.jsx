import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { languages } from "../../shared/translation.js";

export const providers = {
  openai: "OpenAI",
  gemini: "Gemini",
  local: "Локально",
};
export function Options({ items }) {
  return Object.entries(items).map(([value, label]) => (
    <option key={value} value={value}>
      {label}
    </option>
  ));
}

export function Settings({ settings, onClose, onApply }) {
  const [draft, setDraft] = useState(settings);
  const modal = useRef(null);
  useEffect(() => {
    modal.current.showModal();
  }, []);
  const { provider, models, source } = draft;
  return (
    <dialog ref={modal} onCancel={onClose} aria-labelledby="settings-title">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onApply(draft);
        }}
      >
        <div className="modalhead">
          <h2 id="settings-title">Настройки перевода</h2>
          <button
            type="button"
            className="iconbutton"
            aria-label="Закрыть"
            onClick={onClose}
          >
            <X />
          </button>
        </div>
        <label className="formfield">
          Сервис перевода
          <select
            value={provider}
            onChange={(e) => setDraft({ ...draft, provider: e.target.value })}
          >
            <Options items={providers} />
          </select>
        </label>
        {provider === "local" ? (
          <>
            <label className="formfield">
              Язык оригинала
              <select
                value={source}
                onChange={(e) => setDraft({ ...draft, source: e.target.value })}
              >
                <Options items={languages} />
              </select>
            </label>
            <p className="hint">
              {globalThis.Translator
                ? "Браузер может загрузить языковой пакет при первом переводе."
                : "В этом браузере локальный переводчик недоступен."}
            </p>
          </>
        ) : (
          <>
            <label className="formfield">
              Модель
              <input
                required
                value={models[provider]}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    models: { ...models, [provider]: e.target.value },
                  })
                }
              />
            </label>
            <p className="hint">
              Ключ для {providers[provider]} задаётся на сервере в{" "}
              <code>.env.local</code> через{" "}
              <code>
                {provider === "openai" ? "OPENAI_API_KEY" : "GEMINI_API_KEY"}
              </code>
              .
            </p>
          </>
        )}
        <div className="modal-actions">
          <button className="primary">Сохранить</button>
        </div>
      </form>
    </dialog>
  );
}
