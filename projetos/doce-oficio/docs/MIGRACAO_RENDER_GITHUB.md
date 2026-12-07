# Migração Doce Ofício — GitHub + Render + PostgreSQL

**Data:** 07/12/2026  
**Etapa:** implementação de infraestrutura e staging independente.  
**A loja Base44 continua online; sem corte de tráfego e sem cobranças reais.**

## 1. Visão da nova arquitetura

- **GitHub:** repositório público PedroBorgesEng/desktop-tutorial, pasta projetos/doce-oficio.
- **Render:** um único web service executa FastAPI e serve o front-end HTML/CSS/JS. O painel administrativo permanece integrado à mesma aplicação; rotas administrativas exigem autenticação.
- **PostgreSQL:** banco independente das entidades Base44 via SQLAlchemy + psycopg3. Instância criada pelo Blueprint.
- **PagBank:** integração Sandbox isolada por flag explícita, acesso de checkout somente a administradores e verificação de webhook ECDSA. **PRODUÇÃO BLOQUEADA** por LIVE_RELEASE_APPROVED=False e nenhuma rota live.
- **Base44:** versão original React/TanStack hospedada intacta até validação e decisão explícita.

### Onde está o código

- [render.yaml](../../../render.yaml) — infraestrutura de staging declarativa.
- [app/main.py](../app/main.py) — API, login, pedidos e painel.
- [app/database.py](../app/database.py) — conexão PostgreSQL/SQLite.
- [app/models.py](../app/models.py) — usuários, produtos, pedidos e tentativas PagBank.
- [app/pagbank.py](../app/pagbank.py) — comunicação PagBank Sandbox e validação criptográfica.
- [app/static](../app/static) — interface Doce Ofício independente do Base44.
- [.github/workflows/doce-oficio-ci.yml](../../../.github/workflows/doce-oficio-ci.yml) — testes automatizados Python, JavaScript, PostgreSQL e trava live.
- [catalogo_base44_publico.json](../app/catalogo_base44_publico.json) — **apenas catálogo público** exportado do Base44, sem dados de clientes.

**Diferença visual importante:** a interface nova é a versão acadêmica FastAPI, com identidade Doce Ofício, não uma reprodução 1:1 do React/TanStack do Base44. Recursos do Base44 que usam seu SDK e sua autenticação devem ser portados/testados individualmente antes de desativar a versão original.

## 2. Criar um staging no Render conectado ao GitHub

1. Entrar no [Render Dashboard](https://dashboard.render.com/).
2. Conectar o GitHub com permissão para o repositório **PedroBorgesEng/desktop-tutorial**. A conexão depende do proprietário da conta.
3. Selecionar **Blueprints → New Blueprint Instance** e escolher o repositório/branch main.
4. O Render encontrará **render.yaml na raiz**. Revise os recursos antes de aprovar: web service free e PostgreSQL free.
5. Definir **ADMIN_EMAIL** e **ADMIN_PASSWORD** novos e fortes na tela de Secrets do Render. Nunca enviá-los ao chat e nunca gravá-los no GitHub.
6. Criar o Blueprint. Quando estiver pronto, conferir \`/api/health\`, \`/api/products\` e a interface web.
7. Entrar pela interface com o administrador configurado; testar CRUD de produtos, pedidos e controle de acesso.
8. A nova aplicação deve ser validada em **uma URL de staging** independente. **Não** mudar o domínio principal nem excluir o Base44 ainda.

### Banco gratuito não é definitivo

O **Postgres gratuito do Render expira após 30 dias**. Use apenas para teste sem dados pessoais reais. Antes da operação definitiva, migrar para PostgreSQL persistente pago, por exemplo no Render, ou serviço independente compatível; verificar os custos e backups no painel do provedor. Render: https://render.com/docs/free

### Configurações do Blueprint (valores reais nunca em repositório)

| Nome | Uso | Estado inicial |
|---|---|---|
| DATABASE_URL | Conexão com Render Postgres | Conectada via fromDatabase |
| REQUIRE_POSTGRES | Recusa SQLite no staging | true |
| APP_ENV | Impede tokens de reset de senha na resposta | staging |
| ADMIN_EMAIL / ADMIN_PASSWORD | Cria conta administradora inicial | Segredos do Render |
| SEED_DEMO / SEED_SOURCE | Importa catálogo público da loja antiga na primeira inicialização | 1 / base44 |
| PAGBANK_SANDBOX_ENABLED | Ativa somente Checkout Sandbox quando houver credenciais válidas | **false** |
| PAGBANK_SANDBOX_TOKEN | Token novo do Portal do Desenvolvedor (Sandbox) | Ausente |
| PAGBANK_SANDBOX_WEBHOOK_PUBLIC_KEY | Chave pública ECDSA do webhook Sandbox | Ausente |
| PAGBANK_LIVE_ENABLED | Não libera produção mesmo se alterado | **false** e trava em código |

## 3. Dados — o que foi migrado e o que NÃO foi

**Migrado ao repositório:** metadados públicos dos **8 produtos** da loja Base44: nomes, categorias, descrições e preços. O estoque desses produtos não estava definido na origem, então foram atribuídas **10 unidades FICTÍCIAS** por produto exclusivamente para o staging, com marcador explícito \`stock_source=fictitious_staging\`. Isso **não equivale ao estoque real** e exige revisão humana. Categorias usadas: bolos, tortas, doces e cookies.

**Não migrados:** contas de usuário, senhas, dados pessoais, pedidos históricos, pagamentos, imagens hospedadas na biblioteca Base44 e qualquer token/chave. Nenhum cliente deve ser tratado como migrado, e os pedidos antigos continuam acessíveis somente pela versão original. Uma migração segura de usuários e pedidos exige exportação protegida, mapa de IDs, política de consentimento/LGPD e redefinição de senhas. **Jamais commitar os arquivos de exportação com PII.**

## 4. Fluxo do PagBank

- \`GET /api/pagbank/status\`: só expõe estado da configuração, nunca tokens.
- \`POST /api/pagbank/sandbox/checkout\`: administrador autenticado, \`order_id\` existente e não cancelado; recusa pedido já conciliado.
- \`POST /api/pagbank/sandbox/webhook\`: valida assinatura ECDSA no corpo bruto; consulta Checkout e Order no Sandbox e valida referência/valor/moeda.
- \`GET /api/admin/pagbank-attempts\`: tentativas para conciliação do administrador.
- Pagamentos reais **não têm rota de ativação**. O módulo define \`LIVE_RELEASE_APPROVED=False\`, além da flag inicial de produção desativada.

O token compartilhado anteriormente em conversa é considerado exposto. Criar **novo token Sandbox**, sem copiá-lo do Base44 automaticamente. Não habilitar Sandbox até concluir implantação, testes e configuração do webhook público.

**Limitações antes de vendas reais:** estoque, expiração, cancelamento/reembolso/chargeback, rate limiting, recuperação de conta por e-mail, proteção contra automação, dados legais do estabelecimento, migração de PII e homologação oficial PagBank. A confirmação visual do pagamento não equivale a recebimento.

## 5. Plano seguro de corte

1. Publicar staging com banco isolado.
2. Confirmar GitHub Actions **todos verdes**, inclusive PostgreSQL.
3. Testar manualmente cadastro, login, criação/edição de produtos, compra simulada, pedidos, painel e acesso negado a não admin.
4. Reconciliar produtos e dados **privados** somente por processo de importação fora do GitHub.
5. Migrar imagens e recursos visuais remanescentes; eliminar dependências da biblioteca Base44.
6. Homologar fluxo de pagamentos Sandbox, com requests/responses reais, sem expor credenciais.
7. Configurar monitoramento, backup e banco persistente; revisar proteção contra abuso e privacidade.
8. Só após validação, decidir em nova autorização sobre domínio e retirada da versão Base44.

### Reversão

Se o staging falhar, **não mude nada**: a versão Base44 já continua ativa. Se futuramente houver troca de domínio, mantenha plano de retorno ao endereço original e backup do Postgres.

## 6. Execução local (modo demonstração)

\`\`\`bash
cd projetos/doce-oficio
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
APP_ENV=development SEED_DEMO=1 python -m uvicorn app.main:app --reload
\`\`\`

No Windows, ative o ambiente virtual conforme PowerShell. Credenciais locais de admin devem ser definidas como variáveis de ambiente antes da primeira inicialização.

\`\`\`bash
python -m pytest -q
node --check app/static/app.js
node --test tests/frontend.test.mjs
\`\`\`

Projeto original (continua ativo): https://cupcake-gourmet-pite-ii-6e0cb87a.base44.app

Documentação Render Blueprint: https://render.com/docs/blueprint-spec
