# The Rooster — Auditoria e Plano de Melhorias por Sprints

Data da auditoria: 03/12/2026

## 1. Diagnóstico geral

O sistema é hoje um **protótipo funcional**, não um sistema pronto para operação. A interface e os fluxos existem, mas não há servidor: pedidos, cardápio, estoque e configurações ficam no `localStorage` de cada navegador.

**Consequência prática:** o pedido feito no celular do cliente **não chega à loja**. Fechar a loja ou mudar um preço no painel também não afeta o aparelho dos clientes. O selo "Pronto para Operação / Deploy" do `MANUAL_DO_SISTEMA.md` não deve ser mantido.

## 2. Corrigido nesta auditoria

| Área | Problema | Correção |
| :--- | :--- | :--- |
| Layout | Cabeçalho desmontado (estilos apagados no commit `f80c325`) | Estilos restaurados |
| Layout | Botões ilegíveis ("+", "Aplicar", "Esvaziar", excluir) | Cores corrigidas |
| Layout | Menu de categorias escondido atrás do cabeçalho; botão de zoom cobrindo a foto | Reposicionados |
| Layout | Painel admin sobreposto pelo cabeçalho público; estilos vazando entre telas; ícones invisíveis no celular | Painel separado, estilos isolados |
| Pedidos | Senha `#001` repetida entre dias alterava/apagava vários pedidos | Identificador único por pedido |
| Pedidos | Senha zerava às 21h (fuso UTC) | Data local |
| Pedidos | Pedido não podia ser finalizado após "Saiu p/ Entrega" | Fluxo completo |
| Pedidos | Pedido de mesa aparecia como "Retirada" | Tipo "Mesa" com número e status "Servido" |
| Pedidos | Cozinha não via adicionais, observações, endereço, telefone, pagamento | Exibidos no cartão |
| Pedidos | Cancelar apagava o histórico sem confirmação | Confirmação; cancelar/arquivar preservam dados |
| Valores | Cupom aparecia no carrinho, mas o checkout cobrava o valor cheio | Desconto levado até o pedido |
| Valores | Painel mostrava "32 pedidos / R$ 2.850,00" fixos | Dados reais do dia |
| Valores | "Vendas da Semana" somava todo o histórico e incluía cancelados | Últimos 7 dias, sem cancelados |
| Formulários | Máscara de celular errada; cidade fixa "São Paulo" | Máscara corrigida; Indaiatuba |
| Segurança | Senha do cadastro gravada em texto puro | Não é mais armazenada |
| Segurança | Credenciais de admin visíveis na tela de login em produção | Visíveis só em desenvolvimento |
| Robustez | Dado corrompido no navegador derrubava o site | Leitura segura |
| Robustez | Fotos quebrariam após novo deploy | Imagens religadas ao carregar |
| Navegação | Links do rodapé quebrados; Instagram sem destino; sem logout para cliente | Corrigidos |
| Admin | Busca de produtos sem função; datas de despesas um dia antes | Corrigidos |
| Qualidade | Lint falhava | Lint e build passam |
| Dependências | 26 vulnerabilidades (4 críticas) | Restam 3, ligadas à ferramenta de build do Capacitor |

## 3. Pendências conhecidas

### Bloqueadores de lançamento
- Não há backend: pedidos não chegam à loja entre aparelhos.
- Autenticação é simulada: a senha do admin está no código enviado ao navegador, e **qualquer e-mail** entra como cliente com a senha de teste.
- Preços e totais são calculados só no navegador e podem ser adulterados.
- Faltam os dados reais da loja (endereço, telefone, chave PIX, horário). Os valores de exemplo foram removidos na Sprint 0.
- Política de Privacidade e Termos de Uso estão "em elaboração" (LGPD).

### Funcionais
- Não há cadastro de despesas.
- Pedido mínimo (R$ 20) está configurado, mas não é aplicado.
- Taxa de entrega, tempo estimado e horário não têm tela de edição.
- Disponibilidade de produto (esgotado) não tem botão; preço "de/por" não é editável.
- Estoque não baixa com as vendas.
- Adicionais são fixos no código e aparecem até em molhos e sobremesas.
- Arquivar pedido não tem tela de histórico.
- Cliente perde o acompanhamento do pedido ao recarregar a página.

### Conteúdo
- "Tiras de Frango" e "Combo Galo Maluco" usam fotos de hambúrguer.
- Há foto da Coca Zero 2L sem produto cadastrado.
- A galeria do Instagram usa fotos do cardápio, não publicações reais.

### Técnicas
- Pacote JavaScript de ~930 KB e ~17 MB de imagens PNG.
- Testes cobrem só regras principais; não há teste de telas.
- Cardápio salvo no navegador não recebe mudanças feitas no código.
- Navegadores já usados mantêm o estoque de exemplo gravado anteriormente.

## 4. Plano por sprints

Premissas: 1 desenvolvedor, sprints de 1 semana (S0) e 2 semanas (demais). As estimativas são indicativas.

Backend sugerido: **Supabase** (Postgres, autenticação, tempo real, arquivos), mantendo o front na Netlify.

### Sprint 0 — Preparação (1 semana)
- [x] Versionar as correções desta auditoria (branch `fix/auditoria-sistema`)
- [x] Remover dados fictícios e centralizar os dados da loja em `src/config/storeInfo.js`
- [ ] Coletar com o cliente os itens de `DADOS_DO_CLIENTE.md`
- [ ] Iniciar registro da marca no INPI (cliente)
- [x] Limpar a raiz do repositório e atualizar README e manual
- [x] Configurar Vitest e CI (lint, teste, build), com Node 24
- [x] Enviar a branch ao GitHub e confirmar o CI verde

**Pronto quando:** nenhum dado fictício aparece e o CI está verde.

### Sprint 1 — Base de dados e acesso (2 semanas)
- [x] Modelar banco: produtos, categorias, adicionais, pedidos, itens, clientes, configurações, cupons (`supabase/`)
- [ ] Autenticação real com perfis (admin, atendente, cliente) e regras de acesso por linha — código e regras prontos e testados localmente; falta validar no projeto Supabase
- [ ] Migrar cardápio, configurações da loja e imagens para o servidor — carga inicial e envio de fotos prontos; falta criar o projeto e executar (`supabase/README.md`)
- [ ] Recuperação de senha — telas prontas; falta validar o envio de e-mail

**Pronto quando:** mudar um preço no painel reflete em outro aparelho e cliente não acessa dados de admin.

### Sprint 2 — Pedidos de ponta a ponta (2 semanas)
- [x] Criar pedido no servidor, com preço, cupom, taxa e pedido mínimo validados lá
- [x] Senha diária gerada pelo banco
- [ ] Painel em tempo real com alerta sonoro — pronto no código; falta validar o tempo real no Supabase
- [x] Link de acompanhamento e "Meus pedidos"
- [x] Teste automatizado do fluxo cliente → cozinha (no banco local)

**Pronto quando:** pedido feito no celular aparece no computador da loja em poucos segundos.

### Sprint 3 — Pagamento e operação (2 semanas)
- [ ] PIX dinâmico com confirmação automática (Mercado Pago ou Asaas)
- [ ] Avisos de status por WhatsApp
- [ ] Impressão de comanda 80 mm
- [ ] Histórico com detalhes, filtros e motivo de cancelamento
- [ ] Política de Privacidade, Termos e consentimento (texto revisado por responsável jurídico)

**Marco: lançamento piloto** (após piloto de 1 semana na loja).

### Sprint 4 — Gestão do cardápio e da loja (2 semanas)
- [ ] Adicionais e molhos grátis configuráveis por produto (sem depender do texto da descrição)
- [ ] Botão de esgotado, preço "de/por", upload de foto, ordem de exibição
- [ ] Horário automático, taxa por bairro, CEP com preenchimento (ViaCEP)
- [ ] Cadastro de cupons com validade e limite
- [ ] Verificação de idade para bebida alcoólica

### Sprint 5 — Financeiro e estoque (2 semanas)
- [ ] Contas a pagar completas e fluxo de caixa
- [ ] Ficha técnica e baixa automática de insumos
- [ ] Relatórios: ticket médio, horários de pico, mais vendidos, margem
- [ ] Exportação CSV e fechamento de caixa por forma de pagamento

### Sprint 6 — Desempenho, SEO e qualidade (2 semanas)
- [ ] Imagens WebP em tamanhos responsivos (meta: menos de 3 MB no total)
- [ ] Carregamento sob demanda do painel e dos gráficos
- [ ] Meta tags, dados estruturados de restaurante, sitemap
- [ ] Acessibilidade: seleção de entrega/pagamento por teclado, rótulos, contraste
- [ ] Monitoramento de erros e testes ponta a ponta

### Sprint 7 — Aplicativo e fidelização (2 semanas)
- [ ] App Android (Capacitor): ícones, assinatura, publicação na Play Store
- [ ] Notificações push
- [ ] Programa de fidelidade e avaliações reais
- [ ] Integração real com Instagram ou galeria própria

## 5. Decisões pendentes

1. ~~Supabase como backend?~~ Decidido em 03/12/2026: sim.
2. Provedor de pagamento e quem abre a conta (cliente).
3. WhatsApp: API oficial (custo por mensagem) ou link manual no início.
4. O aplicativo Android é prioridade antes da Sprint 7?
