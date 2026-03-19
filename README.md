# WhatsApp Backend — Sistema de Envio via QR Code

Backend completo em TypeScript para envio de mensagens WhatsApp via **whatsapp-web.js** (QR Code / WhatsApp Web).

## Arquitetura

```
src/
├── config/          # Variáveis de ambiente, logger (Winston), Swagger, Redis
├── controllers/     # Handlers HTTP de cada recurso
├── services/        # Lógica de negócio
│   ├── whatsapp.service.ts   # Singleton do cliente WA + QR + sessão
│   ├── auth.service.ts
│   ├── contact.service.ts
│   ├── campaign.service.ts   # Loop de envio gradual
│   └── message.service.ts
├── routes/          # Roteadores Express + validação Zod
├── middlewares/     # Auth JWT, error handler, validação
├── database/        # Prisma client singleton
├── utils/           # phone.util, jwt.util, sleep.util
└── app.ts           # Bootstrap Express
prisma/
├── schema.prisma    # Modelos: User, Contact, Campaign, MessageLog, Settings
└── seed.ts          # Cria admin e settings padrão
```

## Stack

| Camada | Tecnologia |
|--------|-----------|
| Runtime | Node.js 20 |
| Linguagem | TypeScript |
| Framework | Express |
| ORM | Prisma |
| Banco | PostgreSQL 16 |
| Cache/Fila | Redis 7 |
| WhatsApp | whatsapp-web.js (LocalAuth) |
| Autenticação | JWT (jsonwebtoken) |
| Logs | Winston |
| Docs | Swagger / OpenAPI 3.0 |
| Validação | Zod |
| Containers | Docker + docker-compose |

## Pré-requisitos

- Node.js 20+
- Docker & docker-compose
- (Opcional) Google Chrome / Chromium instalado para uso local

## Início Rápido

### 1. Configurar variáveis de ambiente

```bash
cp .env.example .env
# Edite o .env e defina JWT_SECRET seguro
```

### 2. Subir com Docker

```bash
docker-compose up -d
```

Isso sobe automaticamente:
- PostgreSQL na porta 5432
- Redis na porta 6379
- API na porta 3000 (com migrations + seed automáticos)

### 3. Desenvolvimento local (sem Docker)

```bash
# Instalar dependências
npm install

# Subir apenas banco e redis
docker-compose up -d postgres redis

# Gerar cliente Prisma
npm run prisma:generate

# Aplicar migrations
npm run prisma:migrate

# Seed (cria admin)
npm run seed

# Rodar em modo dev
npm run dev
```

## Endpoints Principais

### Auth
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/auth/login` | Obter JWT |
| GET | `/api/auth/me` | Dados do usuário logado |

### WhatsApp
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/whatsapp/connect` | Iniciar conexão |
| GET | `/api/whatsapp/qr` | QR Code (base64 PNG) |
| GET | `/api/whatsapp/qr?format=image` | QR Code como imagem |
| GET | `/api/whatsapp/status` | Status da conexão |
| POST | `/api/whatsapp/disconnect` | Desconectar |

### Contatos
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/contacts` | Criar contato |
| GET | `/api/contacts` | Listar (com filtros) |
| GET | `/api/contacts/tags` | Listar todas as tags |
| GET | `/api/contacts/:id` | Buscar por ID |
| PUT | `/api/contacts/:id` | Atualizar |
| DELETE | `/api/contacts/:id` | Remover |

### Mensagens
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/messages/send` | Enviar mensagem manual |

### Campanhas
| Método | Rota | Descrição |
|--------|------|-----------|
| POST | `/api/campaigns` | Criar campanha |
| GET | `/api/campaigns` | Listar campanhas |
| GET | `/api/campaigns/:id` | Detalhes da campanha |
| PUT | `/api/campaigns/:id` | Atualizar campanha |
| DELETE | `/api/campaigns/:id` | Excluir campanha |
| POST | `/api/campaigns/:id/contacts` | Adicionar contatos |
| DELETE | `/api/campaigns/:id/contacts/:contactId` | Remover contato |
| POST | `/api/campaigns/:id/start` | Iniciar envio |
| POST | `/api/campaigns/:id/pause` | Pausar envio |
| POST | `/api/campaigns/:id/cancel` | Cancelar campanha |

### Logs
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/api/logs` | Histórico de envios |
| GET | `/api/logs/stats` | Estatísticas (total/enviado/falha) |

### Outros
| Método | Rota | Descrição |
|--------|------|-----------|
| GET | `/health` | Health check |
| GET | `/docs` | Swagger UI |

## Fluxo MVP

```
1. POST /api/auth/login → obter token JWT
2. POST /api/whatsapp/connect → inicia cliente
3. GET  /api/whatsapp/qr → escanear QR com WhatsApp
4. GET  /api/whatsapp/status → aguardar status "CONNECTED"
5. POST /api/contacts → cadastrar contatos
6. POST /api/messages/send → enviar mensagem manual
7. POST /api/campaigns → criar campanha
8. POST /api/campaigns/:id/contacts → adicionar contatos
9. POST /api/campaigns/:id/start → iniciar envio gradual
```

## Envio Gradual (Anti-ban)

O sistema de campanhas envia **1 mensagem por vez** com:
- Intervalo configurável (`intervalSeconds` por campanha)
- Jitter aleatório de ±5 segundos por envio
- Detecção de pause/cancel entre cada envio
- Registro de status por contato

## Credenciais Padrão

```
Email: admin@admin.com
Senha: admin123
```

> **Altere antes de usar em produção!**

## Modelos do Banco

```
User            → Usuários do sistema (JWT auth)
Contact         → Contatos WhatsApp (telefone normalizado E.164)
Campaign        → Campanhas de envio com intervalo
CampaignContact → Contatos em cada campanha com status individual
MessageLog      → Histórico completo de envios
Settings        → Configurações chave-valor
```

## Variáveis de Ambiente

| Variável | Descrição | Padrão |
|----------|-----------|--------|
| `PORT` | Porta da API | `3000` |
| `DATABASE_URL` | Connection string Postgres | — |
| `REDIS_HOST` | Host Redis | `localhost` |
| `JWT_SECRET` | Segredo JWT (min 16 chars) | — |
| `WA_SESSION_PATH` | Diretório da sessão WA | `./.wwebjs_auth` |
| `WA_HEADLESS` | Puppeteer headless | `true` |
| `MAX_MESSAGES_PER_HOUR` | Limite de mensagens/hora | `60` |
| `DEFAULT_SEND_INTERVAL_SECONDS` | Intervalo padrão entre envios | `30` |

## Importante

- Este sistema usa **whatsapp-web.js** (automação WhatsApp Web), não a API Oficial Meta.
- Use de forma responsável e controlada, respeitando os Termos de Serviço do WhatsApp.
- O intervalo entre mensagens é essencial para evitar bloqueios de conta.
- A sessão é persistida via `LocalAuth` — não precisa escanear o QR a cada reinício.
