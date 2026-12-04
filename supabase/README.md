# Banco de dados (Supabase)

## Criar o ambiente

1. Crie um projeto em https://supabase.com (região São Paulo). A conta deve ficar com quem vai administrar o sistema.
2. No **SQL Editor**, execute `migrations/0001_base.sql` e depois `seed.sql`.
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

- Nunca edite uma migração já aplicada: crie `migrations/0002_...sql`.
- `seed.sql` é gerado do cardápio do código com `npm run db:seed`. Rodá-lo de novo não sobrescreve o que foi alterado no painel (mas recria produtos da carga inicial que tenham sido excluídos).
- `npm test` aplica migração e carga num Postgres local (PGlite) e confere as regras de acesso.

## O que ainda não usa o servidor

Pedidos, cupom do carrinho, adicionais e estoque continuam no navegador (Sprints 2, 4 e 5). As tabelas de pedidos, cupons e adicionais já existem.
