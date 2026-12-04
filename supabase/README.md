# Banco de dados (Supabase)

## Criar o ambiente

1. Crie um projeto em https://supabase.com (região São Paulo). A conta deve ficar com quem vai administrar o sistema.
2. No **SQL Editor**, execute, nesta ordem, `migrations/0001_base.sql`, `migrations/0002_pedidos.sql` e `seed.sql`.
3. Em **Authentication > URL Configuration**:
   - *Site URL*: o endereço do site publicado.
   - *Redirect URLs*: `<site>/login`, `<site>/redefinir-senha` e os mesmos caminhos em `http://localhost:5173`.
4. Copie `.env.example` para `.env.local` e preencha com a *Project URL* e a chave *anon/publishable* (**Project Settings > API**). Cadastre as mesmas variáveis na Netlify e publique de novo.

Para envio de e-mails em produção, configure um SMTP próprio: o serviço padrão do Supabase tem limite muito baixo.

A loja começa **fechada** no banco. Abra pelo painel quando estiver tudo conferido.

## Primeiro administrador

Cadastre-se pelo site e rode no SQL Editor, com o seu e-mail:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'SEU_EMAIL');
```

Para a equipe, repita o comando com `'attendant'` (vê só os pedidos) ou `'admin'`. A função `set_user_role` faz o mesmo para um administrador logado; ainda não há tela para ela.

## Fotos do cardápio

Enquanto um produto não tem foto no servidor, o app usa a foto embutida. Para enviá-las ao Storage, rode uma vez na sua máquina (PowerShell):

```powershell
$env:SUPABASE_URL = "..."
$env:SUPABASE_SERVICE_ROLE_KEY = "..."
npm run db:upload-images
```

A chave `service_role` ignora todas as regras de acesso: não a salve no repositório, na Netlify nem em variáveis `VITE_`.

## Alterações no banco

- Nunca edite uma migração já aplicada: crie uma nova, com o próximo número (`migrations/0003_...sql`).
- `seed.sql` é gerado do cardápio do código com `npm run db:seed`. Rodá-lo de novo não sobrescreve o que foi alterado no painel (mas recria produtos da carga inicial que tenham sido excluídos).
- `npm test` aplica migração e carga num Postgres local (PGlite) e confere as regras de acesso.

## O que ainda não usa o servidor

Estoque e despesas continuam no navegador (Sprint 5). Os adicionais mostrados na tela ainda são fixos em `src/utils/pricing.js`: se mudar preço de adicional no banco, mude lá também (Sprint 4), senão o pedido é recusado.

## Pedidos

São criados só pela função `create_order`, que recalcula preços, molhos grátis, cupom, taxa e pedido mínimo (aplicado apenas à entrega) e recusa o pedido se o total não bater com o que o cliente viu. Há limite de 5 pedidos a cada 10 minutos por cliente.
