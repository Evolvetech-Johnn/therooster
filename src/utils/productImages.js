import { products as seedProducts } from "../services/mockData";

export const FALLBACK_IMAGE = "/logotherooster-nobg.png";

export const isBundledAsset = (image) =>
  typeof image === "string" &&
  (image.startsWith("/assets/") || image.startsWith("/src/assets/"));

export const getSeedImage = (id) =>
  seedProducts.find((p) => String(p.id) === String(id))?.image;

// O Vite muda o hash dos arquivos a cada build. Imagens salvas no localStorage
// precisam ser religadas ao arquivo atual, senão quebram após um novo deploy.
export const refreshSeedImage = (item) => {
  if (!isBundledAsset(item.image)) return item;
  const image = getSeedImage(item.id);
  return image ? { ...item, image } : item;
};
