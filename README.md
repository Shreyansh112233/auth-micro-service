# Auth Microservice

Production-ready NestJS monorepo with microservices architecture using Kafka, Redis, PostgreSQL, and JWT authentication.

## Architecture

```
┌──────────────┐     ┌─────────┐
│  API Gateway │────▶│  Kafka  │
│  (HTTP/REST) │     └────┬────┘
└──────────────┘          │
                    ┌─────┼──────┐
                    ▼     ▼      ▼
              ┌──────┐ ┌──────┐ ┌──────┐
              │ Auth │ │ User │ │ Task │
              └──┬───┘ └──┬───┘ └──┬───┘
                 │        │        │
            ┌────┘   ┌────┘   ┌────┘
            ▼        ▼        ▼
         Redis    PostgreSQL
```

## Services

| Service | Description | Port |
|---------|-------------|------|
| API Gateway | HTTP entry point, Swagger docs | 3000 |
| Auth Service | JWT auth, login/register/refresh/logout | Kafka |
| User Service | User CRUD, RBAC | Kafka |
| Task Service | Task CRUD, ownership checks | Kafka |

## Quick Start

```bash
# Start everything with Docker
cd docker
docker-compose up --build

# API will be available at http://localhost:3000
# Swagger docs at http://localhost:3000/api/docs
```

## API Endpoints

### Auth (`/api/v1/auth`)
- `POST /register` - Register new user
- `POST /login` - Login (returns access + refresh tokens)
- `POST /refresh` - Refresh access token (requires auth)
- `POST /logout` - Logout (requires auth)

### Users (`/api/v1/users`)
- `GET /me` - Get current user profile
- `GET /` - List all users (admin only)
- `GET /:id` - Get user by ID (admin only)
- `PATCH /:id` - Update user
- `DELETE /:id` - Delete user (admin only)

### Tasks (`/api/v1/tasks`)
- `POST /` - Create task
- `GET /` - List all tasks
- `GET /my` - List current user's tasks
- `GET /:id` - Get task by ID
- `PATCH /:id` - Update task (owner/admin)
- `DELETE /:id` - Delete task (owner/admin)

### Health
- `GET /api/v1/health` - Health check

## Local Development

```bash
# Install dependencies
npm install

# Start infrastructure only
cd docker
docker-compose up zookeeper kafka redis postgres -d

# Run services individually (from project root)
npm run start:dev:api-gateway
npm run start:dev:auth-service
npm run start:dev:user-service
npm run start:dev:task-service
```

## Environment Variables

See `.env` file for all configuration options.

## Tech Stack

- **NestJS** - Node.js framework
- **Kafka** - Inter-service messaging
- **Redis** - Refresh token storage & caching
- **PostgreSQL** - Primary database (TypeORM)
- **JWT** - Access + refresh token authentication
- **Docker** - Containerization
- **Winston** - Structured logging
- **Swagger** - API documentation
