// Leitura segura do localStorage: dados corrompidos não podem derrubar o app.
export const readStorage = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (parsed === null) return fallback;
    if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
    return parsed;
  } catch (error) {
    console.error(`Falha ao ler "${key}" do localStorage`, error);
    return fallback;
  }
};
