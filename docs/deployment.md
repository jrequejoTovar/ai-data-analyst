# AI Data Analyst — Deployment Guide

## 1. Deployment overview

AI Data Analyst consists of independently configurable
application, inference and data access components.

The standard local deployment includes:

- Flask web application.
- PostgreSQL 17.
- Pg Airman MCP server.
- Ollama with a locally hosted language model.

Apache Superset and its native MCP server are optional
components managed independently.

The supplied Compose configuration deploys PostgreSQL
and Pg Airman MCP only.

Flask and Ollama run outside the supplied containers.

## 2. Prerequisites

### Required software

| Component | Requirement |
|---|---|
| Git | Repository and submodule management |
| Python | Python 3.12 recommended |
| Container runtime | Podman or Docker |
| Compose | Compatible Compose provider |
| Ollama | Local or reachable remote inference service |
| OpenSSL | Secure password generation |

The implementation has been validated on macOS using
Python 3.12.8, Podman 5.7.0 and podman-compose 1.5.0.

Linux and Windows with WSL2 are potential deployment
environments but have not been independently validated.

### Hardware considerations

Hardware requirements depend primarily on the selected
language model.

The default Qwen3 8B model requires approximately 5.2 GB
of model storage, in addition to runtime memory,
container images and application dependencies.

A system with 16 GB of RAM is a reasonable starting
point for local experimentation.

This is a practical recommendation rather than a
measured minimum hardware requirement.

### Network requirements

Internet connectivity is required for initial downloads
of container images, Python dependencies and model files.

The frontend also uses externally hosted resources.

The optional public holidays tool requires outbound HTTPS
access to the Nager.Date API.

## 3. Service endpoints

| Service | Default endpoint |
|---|---|
| Flask | http://127.0.0.1:5002 |
| PostgreSQL | 127.0.0.1:5432 |
| PostgreSQL MCP | http://localhost:8001/mcp |
| Ollama | http://localhost:11434 |
| Superset MCP | http://localhost:5008/mcp |
| Superset web interface | Deployment-specific; commonly port 8088 |

PostgreSQL and PostgreSQL MCP are published on loopback
interfaces by the supplied Compose configuration.

The Flask application also listens on loopback.

Superset and Ollama network exposure must be configured
independently.

The MCP endpoints are not conventional web pages.
Use an MCP client session to validate protocol connectivity.

## 4. Repository installation

Clone the repository and initialize its upstream submodule:

```bash
git clone --recurse-submodules \
  https://github.com/jrequejoTovar/ai-data-analyst.git

cd ai-data-analyst
```

For an existing repository:

```bash
git submodule update --init --recursive
```

Verify the submodule:

```bash
git submodule status
```

The PostgreSQL MCP implementation is pinned to a specific
upstream commit.

Project-specific container adaptations are maintained in:

```text
infrastructure/postgres-mcp/
```

The upstream source is not modified directly.

## 5. Environment configuration

Create the local configuration file:

```bash
cp .env.example .env
chmod 600 .env
```

Do not overwrite an existing .env file when upgrading
an established deployment.

Generate two independent database passwords:

```bash
openssl rand -hex 24
openssl rand -hex 24
```

Replace the corresponding placeholders in .env.

Hexadecimal passwords avoid escaping issues when constructing
the PostgreSQL connection URI.

Never commit the local .env file.

### 5.1 Database configuration

| Variable | Purpose |
|---|---|
| POSTGRES_DB | PostgreSQL database name |
| POSTGRES_USER | Administrative database role |
| POSTGRES_PASSWORD | Administrative role password |
| MCP_DB_USER | Restricted analytical role |
| MCP_DB_PASSWORD | Analytical role password |
| POSTGRES_PORT | Published PostgreSQL port |
| MCP_PORT | Published PostgreSQL MCP port |
| POSTGRES_VOLUME | Persistent PostgreSQL volume name |

The administrative and analytical database roles must
be different.

The analytical role is used by Pg Airman MCP.

The Flask application does not require either database
password to establish its MCP connection.

### 5.2 Application configuration

| Variable | Default |
|---|---|
| POSTGRES_MCP_URL | http://localhost:8001/mcp |
| SUPERSET_MCP_URL | http://localhost:5008/mcp |
| SUPERSET_DATABASE_ID | 2 |
| OLLAMA_HOST_URL | http://localhost:11434 |
| OLLAMA_DEFAULT_MODEL | qwen3:8b |
| FLASK_DEBUG | 0 |

Application modules load the root .env file automatically.

Restart the application after modifying its configuration.

If MCP_PORT is changed, update POSTGRES_MCP_URL accordingly.

SUPERSET_DATABASE_ID must identify an authorized database
in the configured Superset environment.

Keep FLASK_DEBUG disabled outside controlled development.

### 5.3 Persistent volume considerations

The Compose configuration uses an explicitly named
PostgreSQL volume.

Before starting a new deployment, review POSTGRES_VOLUME
and check whether that volume already exists.

For example:

```bash
podman volume ls
```

Existing volumes are not automatically reinitialized.

The configured database credentials must match the roles
and passwords already stored in an existing database.

Changing .env does not rotate existing PostgreSQL passwords.

The supplied Compose file also defines explicit container
names. Running multiple copies concurrently requires
distinct container names, ports and database volumes.

## 6. PostgreSQL and MCP deployment

All Compose commands in this guide are executed from
the repository root.

The examples use Podman.

Docker users can replace podman compose with docker compose
and podman with docker, where appropriate.

### 6.1 Validate Compose configuration

```bash
podman compose config --quiet
```

Avoid publishing expanded Compose configuration output
because it may contain database credentials.

### 6.2 Build and start the services

```bash
podman compose up -d --build
```

Check container status:

```bash
podman compose ps
```

The deployment starts:

- ai-analyst-postgres
- ai-analyst-postgres-mcp

PostgreSQL MCP depends on PostgreSQL becoming healthy.

### 6.3 Database initialization

When PostgreSQL starts with an empty data volume,
the initialization scripts are executed in order:

| Script | Responsibility |
|---|---|
| 01_schema.sql | Create the employee table |
| 02_load_data.sql | Import the employee dataset |
| 03_metadata.sql | Add semantic column descriptions |
| 04_security.sql | Configure the restricted analytical role |

The bundled educational dataset contains 12,029 records.

Its original provenance and redistribution terms
remain to be verified.

See NOTICE.md for licensing information.

Initialization scripts run only when the PostgreSQL
data directory is empty.

Do not rerun schema creation scripts against an existing
database without reviewing their destructive operations.

### 6.4 PostgreSQL authentication

Fresh database initialization configures SCRAM-SHA-256
authentication for local and host connections.

The analytical database role is configured without
administrative privileges.

The supplied security script grants analytical read access
to tables in the public schema and configures read-only
transactions by default.

Database privileges provide the principal authorization
boundary. The default read-only transaction setting alone
is not sufficient to enforce authorization.

### 6.5 Verify PostgreSQL

```bash
podman exec ai-analyst-postgres sh -c \
  'PGPASSWORD="$POSTGRES_PASSWORD" psql \
  -h 127.0.0.1 \
  -U "$POSTGRES_USER" \
  -d "$POSTGRES_DB" \
  -c "SELECT COUNT(*) FROM public.employees;"'
```

Expected result:

```text
 count
-------
 12029
```

The command uses the password already available inside
the PostgreSQL container without printing it.

### 6.6 Verify PostgreSQL MCP

```bash
podman compose logs --tail=100 postgres-mcp
```

Check that:

- The MCP server starts in restricted mode.
- The database connection is established.
- The connection pool is initialized.
- The Streamable HTTP service starts successfully.

Protocol-level validation is performed using the Python
integration scripts described later in this guide.

## 7. Ollama configuration

Install Ollama:

https://ollama.com/download

Start the local Ollama service if it is not already running:

```bash
ollama serve
```

In a separate terminal:

```bash
ollama pull qwen3:8b
ollama list
```

Verify connectivity:

```bash
curl http://localhost:11434/api/tags
```

The model identifier must match OLLAMA_DEFAULT_MODEL.

Alternative models can be configured through .env.

Models must support the tool-calling behavior required
by the application.

Changing the model may affect analytical accuracy,
structured output reliability and execution latency.

Alternative models have not been systematically benchmarked.

## 8. Python application installation

From the repository root:

```bash
python3 -m venv .venv

source .venv/bin/activate

python -m pip install -r app/requirements.lock.txt

python -m pip check
```

The repository contains two dependency files:

| File | Purpose |
|---|---|
| app/requirements.txt | Direct application dependencies |
| app/requirements.lock.txt | Validated dependency snapshot |

The lock file is recommended for reproducing the
validated development environment.

The dependency snapshot was generated on macOS
using Python 3.12.

Compatibility across other operating systems and Python
versions has not been independently established.

### 8.1 Start Flask

```bash
python app/app.py
```

Open the application:

http://127.0.0.1:5002

The application initially uses PostgreSQL as its
analytical data source.

The administration interface is available at:

http://127.0.0.1:5002/admin

### 8.2 First analytical request

Ask:

> How many employees are in the dataset?

The expected analytical result is 12,029 employees.

Inspect the operational trace and evidence associated
with the response.

A correct numerical answer should be supported by
a successful database tool result.

## 9. Optional Apache Superset integration

Apache Superset is an independent BI environment.

It is not installed or started by the supplied
AI Data Analyst Compose configuration.

The integration uses the native Superset MCP server.

The Flask application does not require a direct
Superset REST API connection.

### 9.1 Superset prerequisites

An independently installed Superset environment is required.

The Superset version must support its native MCP server
and the corresponding optional dependencies.

Official documentation:

https://superset.apache.org/

The following commands describe the author's existing
containerized Superset environment.

They are not a complete installation guide for Superset.

Container names and Compose filenames may differ
in other installations.

### 9.2 Start the existing Superset environment

From the directory containing the independent
Superset Compose configuration:

```bash
podman-compose -f docker-compose-non-dev.yml up --no-build
```

Leave the services running.

Verify that the Superset web application is operational
before starting its MCP service.

### 9.3 Install the native MCP dependencies

In a separate terminal:

```bash
podman exec -it superset_app \
  uv pip install -e '.[fastmcp]'
```

This command assumes the existing container includes
the Superset source tree and uv.

Installing dependencies inside a running container may
not survive container recreation.

For a reproducible long-term deployment, incorporate
the required dependencies into the Superset image.

### 9.4 Configure MCP port publishing

The existing Superset Compose configuration must publish
the MCP port from the Superset container.

For local experimentation, use a loopback-bound mapping:

```yaml
ports:
  - "127.0.0.1:5008:5008"
```

Add this mapping to the existing Superset application
service without removing its required web port mappings.

If the container does not already publish the MCP port,
recreate the affected service after updating its
Compose configuration.

### 9.5 Start Superset MCP

```bash
podman exec -it superset_app \
  superset mcp run --host 0.0.0.0 --port 5008
```

Leave this terminal running while using Superset MCP.

The listener binds inside the container.

The loopback-bound host port mapping limits local
host exposure but does not replace authentication
or authorization.

### 9.6 Configure AI Data Analyst

In the AI Data Analyst root .env file:

```dotenv
SUPERSET_MCP_URL=http://localhost:5008/mcp
SUPERSET_DATABASE_ID=2
```

Database ID 2 corresponds to the author's demonstration
environment.

Determine the correct authorized database ID for
other installations.

Restart Flask after changing its configuration.

### 9.7 Validate Superset MCP connectivity

From the AI Data Analyst repository root,
with the Python virtual environment active:

```bash
python app/test/test_superset_mcp.py
```

This script checks MCP connectivity and tool discovery.

It does not constitute a complete validation of
Superset analytical query execution.

### 9.8 Select Superset

Open:

http://127.0.0.1:5002/admin

Select Apache Superset as the active analytical source.

Return to the analytical interface and ask:

> What objects are found in the BI environment?

The expected response depends on the datasets and
databases available in the configured Superset instance.

The Superset database is independent of the bundled
PostgreSQL employee dataset unless explicitly configured
to use that database.

### 9.9 Superset security considerations

The application restricts analytical SQL operations
to the configured database ID.

SQL validation requires a single SELECT statement
and rejects certain unsafe statement types.

Application-level validation is not a comprehensive
SQL security boundary.

The Superset environment must independently enforce:

- Appropriate database credentials.
- Read-only database permissions.
- Authorized dataset access.
- Authentication and authorization.
- Query execution and resource limits.

The native MCP service must not be exposed directly
to the public Internet.

## 10. Normal startup and shutdown

### 10.1 Startup

From the repository root:

```bash
podman compose up -d
```

Ensure Ollama is running.

Activate the Python environment:

```bash
source .venv/bin/activate
```

Start Flask:

```bash
python app/app.py
```

If Superset is required, start its independent services
and native MCP server.

### 10.2 Shutdown

Stop Flask using Ctrl+C.

Stop the PostgreSQL and MCP containers:

```bash
podman compose stop
```

Alternatively, remove the Compose containers while
preserving persistent database data:

```bash
podman compose down
```

Use the same Compose project name that was used
when creating the containers.

Do not use the following command unless intentionally
deleting the associated persistent database volume:

```bash
podman compose down -v
```

Stopping the AI Data Analyst services does not stop
Ollama or the independent Superset deployment.

## 11. Distributed deployment

The architecture supports independently located services.

```mermaid
flowchart LR
    subgraph HostA["Application Host"]
        Flask["Flask Application"]
    end

    subgraph HostB["Database Infrastructure"]
        PGMCP["Pg Airman MCP"]
        DB[("PostgreSQL")]
        PGMCP <--> DB
    end

    subgraph HostC["BI Infrastructure"]
        BIMCP["Superset MCP"]
        BI["Apache Superset"]
        BIMCP <--> BI
    end

    subgraph HostD["Inference Infrastructure"]
        Ollama["Ollama"]
        Model["Language Model"]
        Ollama --> Model
    end

    Flask <-->|MCP| PGMCP
    Flask <-->|MCP| BIMCP
    Flask <-->|Ollama API| Ollama
```

The endpoints are configurable independently.

This architecture supports distributed configurations
without changing the analytical orchestration logic.

Distributed deployments require additional infrastructure
and security configuration and have not been comprehensively
validated as part of the current test cycle.

### 11.1 Configuration scenarios

| Scenario | Configuration change |
|---|---|
| Remote PostgreSQL MCP | POSTGRES_MCP_URL |
| Remote PostgreSQL behind local MCP | AIRMAN_MCP_DATABASE_URL on MCP host |
| Remote Superset MCP | SUPERSET_MCP_URL |
| Different Superset database | SUPERSET_DATABASE_ID |
| Remote Ollama | OLLAMA_HOST_URL |
| Alternative model | OLLAMA_DEFAULT_MODEL |

### 11.2 Example distributed configuration

The following addresses are illustrative placeholders:

```dotenv
POSTGRES_MCP_URL=https://pg-mcp.example.internal/mcp
SUPERSET_MCP_URL=https://bi-mcp.example.internal/mcp
OLLAMA_HOST_URL=https://ollama.example.internal
OLLAMA_DEFAULT_MODEL=qwen3:8b
```

These are not operational public endpoints.

The application requires access to the MCP endpoints
and Ollama API.

It does not require direct network access to the
underlying PostgreSQL database or Superset REST API.

Remote endpoint authentication may require additional
client or proxy configuration beyond the current PoC.

### 11.3 Connecting MCP to an external PostgreSQL database

The PostgreSQL connection is configured on the
Pg Airman MCP server.

The relevant variable is:

```text
AIRMAN_MCP_DATABASE_URL
```

A remote connection URI may follow this pattern:

```text
postgresql://USER:PASSWORD@db.example.internal:5432/DB?sslmode=verify-full
```

Use an appropriately restricted analytical account,
URL-encoded credentials and validated TLS configuration.

The external database must already contain the required
schema, data and permissions.

The bundled initialization scripts are not automatically
applied to external databases.

The supplied Compose file is intended for the bundled
local PostgreSQL deployment.

An MCP-only deployment requires a separate Compose
configuration or an independently managed MCP server.

### 11.4 SSH tunneling

For controlled experimentation, a remote MCP service
can be accessed through an SSH tunnel.

For example:

```bash
ssh -N \
  -L 8001:127.0.0.1:8001 \
  user@mcp-server.example.internal
```

The local application can then use:

```dotenv
POSTGRES_MCP_URL=http://localhost:8001/mcp
```

The local port must be available.

The tunnel must remain active during application use.

SSH tunneling is an example of a private connectivity
mechanism, not a complete production security design.

## 12. Troubleshooting

| Symptom | Recommended checks |
|---|---|
| Submodule directory is empty | Run git submodule update --init --recursive |
| Container build fails | Verify the upstream submodule, build context and container runtime |
| PostgreSQL container fails | Review initialization logs, credentials and volume state |
| Database password changes have no effect | Existing roles require explicit password rotation |
| Employee count differs from 12029 | Check dataset import and existing volume contents |
| MCP cannot connect to PostgreSQL | Check MCP credentials, network and database role |
| Flask cannot reach PostgreSQL MCP | Check POSTGRES_MCP_URL, port mapping and service logs |
| Ollama model unavailable | Check the configured model and run ollama list |
| Ollama tool calling fails | Check model compatibility and available resources |
| Python import fails | Activate the virtual environment and install the lock file |
| MCP SDK compatibility error | Verify the pinned mcp dependency version |
| Superset MCP unavailable | Check native MCP process and port 5008 mapping |
| Superset SQL rejected | Check permitted database ID and SQL validation |
| Environment changes ignored | Restart the affected application or service |
| Flask UI unavailable | Verify that port 5002 is available |
| External holiday tool fails | Check DNS, HTTPS connectivity and Nager.Date availability |

### Useful diagnostic commands

```bash
podman compose ps

podman compose logs --tail=100 postgres

podman compose logs --tail=100 postgres-mcp

ollama list

python -m pip check
```

Avoid publishing logs containing credentials, sensitive
query results or personal information.

## 13. Deployment security checklist

Before using the local demonstration:

- Replace all password placeholders.
- Use different administrative and analytical credentials.
- Protect the local .env file.
- Confirm that PostgreSQL uses SCRAM-SHA-256 authentication.
- Verify that the analytical role cannot modify data.
- Confirm PostgreSQL MCP restricted mode.
- Verify loopback-bound local service ports.
- Keep Flask debug mode disabled.
- Review the selected Superset database ID.
- Avoid exposing unauthenticated services publicly.

The application does not currently implement complete
multi-user authentication, authorization, tenant isolation
or persistent enterprise auditing.

The administration interface is intended for a trusted
local user.

The selected analytical source is application-wide,
not isolated per authenticated user.

Do not use this PoC with sensitive production data
without additional security engineering and review.

## 14. Backup and persistence

PostgreSQL data is stored in a persistent container volume.

Backups should be stored outside the Git repository
and protected appropriately.

For an established database, use PostgreSQL backup
procedures such as pg_dump or a suitable physical
backup strategy.

A container volume export should be performed only
under conditions that ensure database consistency.

Backup creation alone does not demonstrate recoverability.

Restore procedures must be tested separately.

## 15. Final verification

A successful local deployment should demonstrate:

- PostgreSQL running with the initialized dataset.
- Restricted PostgreSQL MCP connectivity.
- Ollama serving the configured model.
- Flask serving the analytical interface.
- Successful deterministic regression tests.
- A data-grounded ASK response.
- A completed INVESTIGATE workflow.
- Operational trace and evidence presentation.
- Optional Superset MCP connectivity when configured.

See [Testing and Validation](testing.md) for detailed
test commands and the current validation scope.

---

[Architecture](architecture.md) |
[Project overview](../README.md)
