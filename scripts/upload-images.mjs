// Envia as fotos do cardápio ao Storage e grava a URL em cada produto.
// Usa a chave service_role: rode só na sua máquina e nunca a coloque no front.
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { loadCatalog } from "./catalog.mjs";

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY (ver supabase/README.md).");
  process.exit(1);
}

const BUCKET = "product-images";
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
const { products, fileUrl } = loadCatalog();

let failures = 0;
for (const product of products) {
  const name = `seed/${product.id}.png`;
  const upload = await supabase.storage
    .from(BUCKET)
    .upload(name, readFileSync(fileUrl(product.image)), {
      contentType: "image/png",
      upsert: true,
    });

  let error = upload.error;
  if (!error) {
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(name);
    // Não troca fotos já definidas pelo administrador
    ({ error } = await supabase
      .from("products")
      .update({ image_url: data.publicUrl })
      .eq("id", product.id)
      .is("image_url", null));
  }

  if (error) failures += 1;
  console.log(`${error ? "FALHOU" : "ok"} ${product.id} ${product.name}${error ? `: ${error.message}` : ""}`);
}

process.exit(failures ? 1 : 0);
