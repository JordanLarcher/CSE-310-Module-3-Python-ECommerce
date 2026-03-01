# 🛒 Python E-Commerce Microservices Platform

A microservices-based e-commerce platform built with **FastAPI**, **PostgreSQL**, **Redis**, and **Kafka**. This project demonstrates a modern, scalable architecture for an online marketplace with role-based user management (buyers, sellers, and admins), JWT authentication, event-driven communication, and a Tailwind CSS frontend.

> **CSE-310 Module 3** — Applied Programming in Python

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture Overview](#architecture-overview)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Getting Started](#getting-started)
  - [1. Clone the Repository](#1-clone-the-repository)
  - [2. Environment Variables](#2-environment-variables)
  - [3. Start the Infrastructure](#3-start-the-infrastructure)
  - [4. Install Python Dependencies](#4-install-python-dependencies)
  - [5. Run the Auth Service](#5-run-the-auth-service)
  - [6. Build the Frontend](#6-build-the-frontend)
- [Docker Services](#docker-services)
- [Database Schema](#database-schema)
- [Configuration](#configuration)
- [API Documentation](#api-documentation)
- [Development](#development)
- [Roadmap](#roadmap)
- [License](#license)

---

## Features

- **User Authentication** — Secure sign-up and login with Argon2 password hashing and JWT tokens
- **Role-Based Access Control** — Three user roles: `buyer`, `seller`, and `admin`
- **Microservices Architecture** — Independently deployable services communicating through Kafka
- **Async-Ready** — Built on FastAPI with async database drivers (asyncpg)
- **Event-Driven Messaging** — Apache Kafka for decoupled inter-service communication
- **Caching Layer** — Redis for fast data retrieval and session management
- **Database Migrations** — Alembic for safe, version-controlled schema changes
- **Modern Frontend** — Tailwind CSS for responsive, utility-first styling
- **Fully Containerized** — Docker Compose orchestration for all infrastructure services

---

## Tech Stack

| Layer           | Technology                            |
|-----------------|---------------------------------------|
| **Framework**   | FastAPI 0.129                         |
| **Language**    | Python 3.13+                          |
| **Database**    | PostgreSQL 15 (Alpine)                |
| **ORM**         | SQLAlchemy 2.0                        |
| **Migrations**  | Alembic 1.18                          |
| **Auth**        | PyJWT + Passlib (Argon2)              |
| **Caching**     | Redis 7 (Alpine)                      |
| **Messaging**   | Apache Kafka 7.4 (Confluent)          |
| **HTTP Client** | httpx 0.28                            |
| **Logging**     | Loguru 0.7                            |
| **Frontend**    | Tailwind CSS 4.1                      |
| **Packaging**   | Poetry                                |
| **Containers**  | Docker Compose                        |

---

## Architecture Overview

```
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│   Frontend   │────▶│ Auth Service │────▶│  PostgreSQL   │
│ (Tailwind)   │     │  (FastAPI)   │     │  (auth_db)    │
└──────────────┘     └──────┬───────┘     │  (product_db) │
                            │             └──────────────┘
                            │
                     ┌──────▼───────┐     ┌──────────────┐
                     │    Kafka     │◀───▶│    Redis      │
                     │  (Broker)   │     │   (Cache)     │
                     └──────┬───────┘     └──────────────┘
                            │
                     ┌──────▼───────┐
                     │  Zookeeper   │
                     └──────────────┘
```

The platform follows a microservices pattern where each service owns its own database and communicates with other services through Kafka message topics. Redis provides a shared caching layer for frequently accessed data.

---

## Project Structure

```
.
├── services/                      # Backend microservices
│   ├── auth_service/              # Authentication & user management
│   │   ├── main.py                # FastAPI app, endpoints, JWT & password logic
│   │   └── database.py            # SQLAlchemy engine, User model, DB init
│   └── config.py                  # Centralized config (env vars for DB, Redis, Kafka)
│
├── frontend/                      # Frontend application
│   ├── src/
│   │   ├── input.css              # Tailwind CSS source
│   │   └── output.css             # Compiled CSS output
│   └── package.json               # Node.js dependencies
│
├── compose.yaml                   # Docker Compose (PostgreSQL, Redis, Kafka, etc.)
├── init.sql                       # Database initialization script
├── pyproject.toml                 # Python dependencies (Poetry)
├── poetry.lock                    # Locked dependency versions
└── .gitignore                     # Git ignore rules
```

---

## Prerequisites

Make sure you have the following installed before getting started:

- **Python 3.13+** — [Download](https://www.python.org/downloads/)
- **Poetry** — [Install Guide](https://python-poetry.org/docs/#installation)
- **Docker & Docker Compose** — [Get Docker](https://docs.docker.com/get-docker/)
- **Node.js & npm** — [Download](https://nodejs.org/) *(for building the frontend)*

---

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/JordanLarcher/CSE-310-Module-3-Python-ECommerce.git
cd CSE-310-Module-3-Python-ECommerce
```

### 2. Environment Variables

Create a `.env` file in the project root with the following values:

```env
# PostgreSQL
POSTGRES_USER=admin
POSTGRES_PASSWORD=admin_password
POSTGRES_SERVER=localhost
POSTGRES_PORT=5432

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# Kafka
KAFKA_BOOTSTRAP_SERVERS=localhost:9092
```

> **Note:** When running services inside Docker, change `POSTGRES_SERVER` to `db`, `REDIS_HOST` to `redis`, and `KAFKA_BOOTSTRAP_SERVERS` to `kafka:29092`.

### 3. Start the Infrastructure

Spin up PostgreSQL, Redis, Kafka, and Zookeeper with Docker Compose:

```bash
docker compose up -d
```

This will:
- Start a **PostgreSQL 15** database and automatically run `init.sql` to create the `auth_db` and `product_db` databases
- Start a **Redis 7** caching server
- Start **Zookeeper** and **Kafka** for event-driven messaging
- Start **Kafka UI** at [http://localhost:8080](http://localhost:8080) for monitoring topics and messages

Verify all services are running:

```bash
docker compose ps
```

### 4. Install Python Dependencies

```bash
poetry install
```

### 5. Run the Auth Service

```bash
poetry run uvicorn services.auth_service.main:app --reload
```

The API will be available at [http://localhost:8000](http://localhost:8000).

FastAPI automatically generates interactive API docs:
- **Swagger UI** — [http://localhost:8000/docs](http://localhost:8000/docs)
- **ReDoc** — [http://localhost:8000/redoc](http://localhost:8000/redoc)

### 6. Build the Frontend

```bash
cd frontend
npm install
npx @tailwindcss/cli -i src/input.css -o src/output.css
```

---

## Docker Services

The `compose.yaml` defines the following infrastructure services:

| Service        | Image                              | Port  | Description                        |
|----------------|-------------------------------------|-------|------------------------------------|
| **db**         | `postgres:15-alpine`               | 5432  | Primary relational database        |
| **redis**      | `redis:7-alpine`                   | 6379  | In-memory cache                    |
| **zookeeper**  | `cp-zookeeper:7.4.0`              | 2181  | Kafka coordination service         |
| **kafka**      | `cp-kafka:7.4.0`                  | 9092  | Message broker for async events    |
| **kafka-ui**   | `provectuslabs/kafka-ui:latest`   | 8080  | Web UI for Kafka cluster monitoring |

### Useful Docker Commands

```bash
# Start all services in the background
docker compose up -d

# View logs for a specific service
docker compose logs -f db

# Stop all services
docker compose down

# Stop all services and remove volumes (fresh start)
docker compose down -v
```

---

## Database Schema

The platform uses two PostgreSQL databases, created automatically by `init.sql`:

### `auth_db` — Authentication Database

**`users` table:**

| Column            | Type    | Constraints                | Description              |
|-------------------|---------|----------------------------|--------------------------|
| `id`              | Integer | Primary Key, Indexed       | Unique user identifier   |
| `email`           | String  | Unique, Indexed            | User email address       |
| `hashed_password` | String  |                            | Argon2-hashed password   |
| `role`            | String  | Default: `"buyer"`         | User role: `buyer`, `seller`, or `admin` |

### `product_db` — Product Database

Reserved for the product service (schema to be defined).

---

## Configuration

All configuration is managed through environment variables, loaded via `python-dotenv`. Defaults are provided for local development.

| Variable                    | Default            | Description                         |
|-----------------------------|--------------------|-------------------------------------|
| `POSTGRES_USER`             | `admin`            | PostgreSQL username                 |
| `POSTGRES_PASSWORD`         | `admin_password`   | PostgreSQL password                 |
| `POSTGRES_SERVER`           | `localhost`        | PostgreSQL host                     |
| `POSTGRES_PORT`             | `5432`             | PostgreSQL port                     |
| `REDIS_HOST`                | `localhost`        | Redis host                          |
| `REDIS_PORT`                | `6379`             | Redis port                          |
| `KAFKA_BOOTSTRAP_SERVERS`   | `localhost:9092`   | Kafka bootstrap servers             |

JWT settings are defined in `services/config.py`:
- **Algorithm:** HS256
- **Secret Key:** Configured in the `Config` class (use an environment variable in production)

---

## API Documentation

Once the auth service is running, FastAPI provides auto-generated interactive documentation:

- **Swagger UI:** [http://localhost:8000/docs](http://localhost:8000/docs)
- **ReDoc:** [http://localhost:8000/redoc](http://localhost:8000/redoc)

### Authentication Flow

1. **Register** — Create a new user account with email, password, and role
2. **Login** — Authenticate with email and password to receive a JWT token
3. **Access Protected Routes** — Include the JWT token in the `Authorization` header as a Bearer token

Passwords are hashed using the **Argon2** algorithm before being stored in the database.

---

## Development

### Adding a New Service

1. Create a new directory under `services/` (e.g., `services/product_service/`)
2. Add a `main.py` with a FastAPI app instance
3. Add a `database.py` with SQLAlchemy models pointing to the appropriate database
4. Import shared configuration from `services.config`
5. Run the service with `uvicorn services.<service_name>.main:app --reload --port <port>`

### Database Migrations

The project includes **Alembic** for managing database schema changes:

```bash
# Generate a new migration
poetry run alembic revision --autogenerate -m "describe your change"

# Apply migrations
poetry run alembic upgrade head
```

### Kafka Topics

Use the **Kafka UI** at [http://localhost:8080](http://localhost:8080) to view, create, and manage topics and consumer groups.

---

## Roadmap

- [x] Project scaffolding and infrastructure setup
- [x] Docker Compose with PostgreSQL, Redis, Kafka
- [x] Authentication service foundation (User model, Argon2 hashing, JWT)
- [x] Centralized configuration management
- [x] Frontend setup with Tailwind CSS
- [ ] Complete auth service endpoints (register, login, token refresh)
- [ ] Product service (CRUD operations, search, categories)
- [ ] Order service (cart, checkout, order history)
- [ ] Kafka event producers and consumers
- [ ] Redis caching integration
- [ ] Frontend pages and UI components
- [ ] API gateway / reverse proxy
- [ ] Automated testing

---

## License

This project was created as part of the **CSE-310** course curriculum. Please refer to your institution's academic policies regarding code reuse.
