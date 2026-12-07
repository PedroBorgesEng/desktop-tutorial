# Doce Ofício — loja de doces artesanais

Projeto integrador em Engenharia de Software, com uma **loja virtual em Base44/TanStack Start** (preparada para pagamentos de teste com PagBank) e uma **implementação acadêmica alternativa em Python/FastAPI**.

- [Abrir projeto Doce Ofício](projetos/doce-oficio/)
- [Código da loja web](projetos/doce-oficio/loja-web/)
- [Documentação PagBank](projetos/doce-oficio/loja-web/docs/PAGBANK_SETUP.md)
- [Documentação da alteração de nome](projetos/doce-oficio/docs/MIGRACAO_NOME_2026-11-17.md)

**Ambiente comercial:** nenhum pagamento real está habilitado. As credenciais de API devem permanecer apenas em segredos protegidos do Base44.

## Migração GitHub + Render — staging (dezembro de 2026)

A implantação independente está **configurada no código**, mas o novo serviço não foi provisionado: precisa conectar a conta Render ao repositório e aprovar o Blueprint `render.yaml`.

- [Configuração Render gratuito + Neon PostgreSQL gratuito](render.yaml)
- [Passo a passo completo e plano de corte](projetos/doce-oficio/docs/MIGRACAO_RENDER_GITHUB.md)
- [Testes automatizados do staging](.github/workflows/doce-oficio-ci.yml)
- [Aplicação autônoma FastAPI](projetos/doce-oficio/app)
- [Interface histórica Base44 (continua ativa)](https://cupcake-gourmet-pite-ii-6e0cb87a.base44.app)

**O Banco novo não foi criado** enquanto não houver autorização/conexão Render. Contas e pedidos privados não são copiados ao GitHub. PagBank produção continua bloqueado, e o banco de teste gratuito Render expira em 30 dias.
