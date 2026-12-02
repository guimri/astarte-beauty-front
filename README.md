# Astarte Beauty — Front-end

E-commerce de produtos de beleza desenvolvido para a disciplina **Laboratório de Engenharia de Software (LES), 2º semestre de 2026 — FATEC**.

Este repositório é a interface web (loja e área administrativa). Os dados e as regras de negócio ficam na API: [astartebeautyback](https://github.com/guimri/astartebeautyback). Para usar o sistema, o back-end precisa estar rodando.

## Funcionalidades

**Loja (cliente)**
- Catálogo com busca e filtros, e página de detalhe do produto
- Cadastro de cliente, login e Minha Conta, com dados pessoais, senha, endereços, cartões e preferências de perfil
- Carrinho mantido no servidor, com bloqueio temporário dos itens, aviso antes de expirar e lista de itens retirados por falta de estoque
- Checkout com frete, cupons promocionais e de troca, e pagamento com um ou mais cartões
- Acompanhamento de pedidos (validação do pagamento, transporte e entrega) e solicitação de troca
- Notificações
- Chatbot de recomendação com IA generativa, que considera o histórico e as preferências do cliente e alerta sobre usos de risco

**Administração** (`/admin`, perfis administrador e gerente de vendas)
- Análise de vendas por categoria e período, com gráfico e tabela (só administrador)
- Produtos: cadastro, alteração, ativação, inativação manual e automática
- Estoque: entradas e histórico
- Vendas: despacho e entrega de pedidos
- Trocas: autorização, negação e recebimento, com geração de cupom de troca
- Clientes: consulta, detalhe com transações, inativação e exclusão
- Recomendação: versões do modelo treinado, ranking por cliente, avaliações do chatbot e retreino manual
- Parâmetros do sistema e log de transações

## Tecnologias

- React 19 + TypeScript + Vite
- React Router 7
- Recharts (gráficos) e lucide-react (ícones)
- Cypress 16 (testes E2E)

## Arquitetura

O código segue um MVC organizado à mão dentro de `src/`:

| Pasta | Papel |
|---|---|
| `src/api/` | Cliente HTTP da API (`http.ts`) e um módulo por domínio (`authApi`, `cartApi`, `ordersApi`, `chatApi`, …), que convertem as respostas para os tipos do front |
| `src/controllers/` | Estado da aplicação (`AppStore`), hooks com as ações de cada domínio (`useCartController`, `useSessionController`, …) e efeitos globais (`AppWatchers`: carrinho, notificações, sessão) |
| `src/models/` | Tipos, regras e validações do lado do cliente, listas fixas e formatação |
| `src/views/` | Componentes reutilizáveis (`components/`) e páginas da loja e da administração (`pages/`, `pages/admin/`) |
| `src/utils/` | Máscaras de entrada (CPF, CEP, telefone, cartão) e formatação de moeda e datas |

O endereço da API está em `src/api/http.ts` (`http://localhost:8080`). O token JWT da sessão fica no `sessionStorage` da aba, então recarregar a página (F5) não desloga, mas fechar a aba sim.

## Como rodar

### Pré-requisitos

- Node.js 20.19+ ou 22.12+ (exigência do Vite 8)
- Back-end rodando em `http://localhost:8080`, com o PostgreSQL. Veja o README do [astartebeautyback](https://github.com/guimri/astartebeautyback).

### Passos

```bash
npm install
npm run dev
```

A aplicação abre em **http://localhost:5173**. Essa porta já está liberada no CORS do back-end.

### Acessos

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | `admin@astarte.com` | `Admin@2026` |
| Gerente de vendas | `gerente@astarte.com` | `Gerente@2026` |
| Clientes de demonstração do chatbot | `camila.rocha@clientes.astarte.com`, `lucas.ferreira@clientes.astarte.com` | `SenhaForte@123` |

O administrador e o gerente são criados pelo back-end na primeira inicialização. As clientes de demonstração só existem depois de rodar `npm run massa:chatbot`. Outros clientes se cadastram em `/cadastrar`.

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento do Vite |
| `npm run build` | Checagem de tipos (`tsc -b`) e build de produção em `dist/` |
| `npm run preview` | Serve o build de produção |
| `npm run lint` | ESLint |
| `npm run cypress:open` | Abre o Cypress no modo interativo |
| `npm run cypress:run` | Roda todos os testes E2E no modo headless |
| `npm run massa:analise` | Cria a massa de vendas de nov/2025 em diante para a análise gráfica |
| `npm run massa:chatbot` | Cria clientes, compras, preferências e conversas para o chatbot e treina o modelo |

### Massas de dados

Os scripts ficam em `scripts/` e usam a própria API (cadastro, carrinho, checkout, aprovação, entrega). Alguns ajustes, como mover a data das compras, são feitos direto no banco (`localhost:5432`, usuário `astarte`). Os dois scripts podem ser rodados de novo sem duplicar dados.

1. `npm run massa:analise` cadastra 10 produtos e vendas mês a mês. Demora cerca de 15 minutos por causa da validação simulada do pagamento.
2. `npm run massa:chatbot` depende da massa anterior. O back-end precisa estar com a variável `GEMINI_API_KEY` configurada, porque o script conversa com o chatbot de verdade.

Para usar outra URL da API, defina a variável `API_URL`.

## Testes E2E (Cypress)

Pré-requisitos: banco e back-end no ar, e o front rodando em `http://localhost:5173` (`npm run dev`).

```bash
npx cypress run                                  # todos os specs
npx cypress run --spec "cypress/e2e/vendas/**"   # uma pasta
npm run cypress:open                             # modo interativo
```

| Pasta | Cobertura |
|---|---|
| `cypress/e2e/clientes/` | Cadastro, consulta, alteração, inativação e exclusão de clientes |
| `cypress/e2e/vendas/` | Carrinho, compra com dados cadastrados ou novos, cupons, múltiplos cartões e requisitos não funcionais |
| `cypress/e2e/posvenda/` | Bloqueio do carrinho, validação do pagamento, entrega e trocas |
| `cypress/e2e/analise/` | Análise de vendas, que usa a massa de `npm run massa:analise` |

Os comandos personalizados ficam em `cypress/support/`. As tasks do `cypress.config.ts` acessam o PostgreSQL diretamente para preparar cenários, como inserir cupons, envelhecer o carrinho e conferir os totais da análise. Prints de falhas e vídeos não são versionados.
