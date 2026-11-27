import { cloudTranslation } from "../server/providers.js";
import { defaultModels } from "../shared/translation.js";

const model = process.argv[2] || defaultModels.openai;
try {
  const text = await cloudTranslation(
    { provider: "openai", model, target: "ru", text: "Hello, world!" },
    process.env,
    AbortSignal.timeout(20000),
  );
  console.log(`${model} ответила на запрос перевода: ${text}`);
} catch (error) {
  console.error(`Проверка ${model}: ${error.message}`);
  process.exitCode = 1;
}
