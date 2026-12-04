# The Rooster 🍗

Cardápio digital e pedidos para The Rooster - Frango no Balde (Indaiatuba-SP).

> **Estágio atual: protótipo.** Não há backend: pedidos, cardápio, estoque e configurações ficam no navegador de cada aparelho, e o login é simulado. Ainda não deve ser usado na operação. Veja o [plano de melhorias](PLANO_DE_MELHORIAS.md).

## Tecnologias

React 19, Vite, React Router, Framer Motion, Swiper, Recharts e Capacitor (Android). Deploy na Netlify.

## Como rodar

Requer Node 24.15 ou superior (ver `.nvmrc`).

```bash
npm ci
npm run dev
```

Abre em http://localhost:5173. As credenciais de teste aparecem na tela de login apenas em desenvolvimento.

## Servidor (Supabase)

Sem variáveis de ambiente o app roda em **modo local**, como descrito acima. Com `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` definidas, login, cardápio e configuração da loja passam a vir do servidor; pedidos e estoque ainda ficam no navegador. Passo a passo em [supabase/README.md](supabase/README.md).

## Scripts

| Comando | Função |
| :--- | :--- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run lint` | Análise estática |
| `npm test` | Testes automatizados (Vitest) |
| `npm run build` | Build de produção em `dist/` |
| `npm run preview` | Serve o build localmente |

O GitHub Actions (`.github/workflows/ci.yml`) roda lint, testes e build a cada push e pull request.

## Dados da loja

Endereço, telefone, chave PIX e horário ficam em `src/config/storeInfo.js`. Campos vazios não aparecem no site. A lista do que falta receber do cliente está em [DADOS_DO_CLIENTE.md](DADOS_DO_CLIENTE.md).

## Documentos

- [Manual do sistema](MANUAL_DO_SISTEMA.md)
- [Plano de melhorias](PLANO_DE_MELHORIAS.md)
- [Guia do app na Play Store](GUIA_APP_PLAYSTORE.md)
