# Laudo de Qualidade — Doce Ofício (PIT II)

**Atualizado em 07/12/2026.** Relatório técnico inicial; não substitui cinco avaliações humanas nem homologação de pagamentos.

## Escopo e metodologia
Sistema web Doce Ofício (React, JavaScript, TanStack Start, Base44) e implementação acadêmica alternativa (Python/FastAPI e SQLite). Evidências consolidadas a partir do histórico de desenvolvimento e arquivos versionados.

## Problemas, correções e evidências

| Problema identificado | Correção implementada | Evidência |
|---|---|---|
| Leitura incorreta do comprimento da assinatura criptográfica DER | Correção de parser e validação de assinaturas ECDSA válidas/adulteradas | `loja-web/src/lib/pagbank-assinatura.js`, `loja-web/tests/pagbank-signature.test.mjs` |
| Estoque baixado antes da confirmação de pagamento | Reservas temporárias contabilizadas via `ledger_v2` | `loja-web/src/lib/estoque-ledger.server.js`, `loja-web/tests/pagbank-stock.test.mjs` |
| Impossibilidade de concluir uma compra para apresentação sem ativar pagamentos | Simulação local de Pix/cartão, recibo `SIM-`, sem cobrança nem pedido real | `loja-web/src/lib/compra-demo.js`, `loja-web/tests/compra-demo.test.mjs` |
| Homologação pendente e risco de cobrança comercial não aprovada | Restrição do Checkout Sandbox e trava `LIVE_RELEASE_APPROVED=false` | `loja-web/src/routes/api/checkout.js`, `loja-web/src/lib/pagbank.server.js` |

No histórico de **17/11/2026**, foram registrados **20 testes automatizados aprovados**, compilação e lint aprovados. Esse dado é histórico e **não** representa uma nova execução em 07/12/2026.

## Limitações e recomendações
- Obter cinco testes com colegas reais: nome, data, ações, o que funcionou, falhas e não testado.
- Inserir capturas reais do catálogo, carrinho, recibo fictício e painel administrativo, sem dados pessoais.
- Melhorar concorrência de estoque com reserva atômica, reconciliação e cancelamentos antes de vendas reais.
- Completar homologação e testes financeiros com PagBank; vendas reais continuam desativadas.

**Parecer:** apto à demonstração acadêmica com restrições; **não aprovado para vendas comerciais reais**.

Site: https://cupcake-gourmet-pite-ii-6e0cb87a.base44.app

Código: https://github.com/PedroBorgesEng/desktop-tutorial/tree/main/projetos/doce-oficio/loja-web

Histórico do recurso de simulação: https://github.com/PedroBorgesEng/desktop-tutorial/commit/65449126e80991d7286b9d555b67bd11fe4ea6cf
