# AI Data Analyst

### Connecting Large Language Models to Enterprise Data
From simple questions to AI-assisted investigations.

![Python](https://img.shields.io/badge/Python-3.12-blue)
![MCP](https://img.shields.io/badge/Protocol-MCP-purple)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-blue)
![Ollama](https://img.shields.io/badge/LLM-Ollama-black)
[![Regression tests](https://github.com/jrequejoTovar/ai-data-analyst/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/jrequejoTovar/ai-data-analyst/actions/workflows/ci.yml)
![License](https://img.shields.io/badge/License-MIT-green)

## Overview

AI Data Analyst is a local-first, AI-powered analytics application
demonstrating how Large Language Models (LLMs) can interact with
relational databases and Business Intelligence platforms through
the Model Context Protocol (MCP).

Developed as an independent educational project for a graduate
Data Visualization course, it explores how LLM-powered applications
can move beyond conversational interfaces to perform autonomous
data discovery, SQL generation, iterative analytical investigation,
evidence-based synthesis and data visualization.

The application supports direct PostgreSQL analytics and optional
Apache Superset integration, using locally hosted language models
through Ollama.

The implementation uses Python and explicit agent orchestration
without relying on high-level agentic frameworks, making the
underlying architectural patterns accessible for learning and
experimentation.

![AI Data Analyst interface](docs/images/home.png)

## Key capabilities

- Adaptive routing between ASK and INVESTIGATE workflows.
- Dynamic discovery and invocation of MCP tools.
- Metadata-driven SQL generation using database column descriptions.
- Iterative analytical investigations and evidence evaluation.
- Structured analytical outputs with evidence references.
- Real-time operational progress through NDJSON streaming.
- Evidence-driven visualization using Chart.js, including grouped charts and explicit percentage units.
- Numerical grounding rules for derived analytical metrics.
- Extensible Python function-calling architecture.
- Configurable PostgreSQL and Apache Superset data sources.
- Restricted database access and externalized credentials.
- Reproducible container infrastructure and pinned dependencies.

## Architecture

```mermaid
flowchart TD
    UI["Web Interface"]
    API["Flask Application"]
    Router["Router Agent"]
    ASK["ASK Workflow"]
    INV["INVESTIGATE Workflow"]
    Analyst["Data Analyst Agent"]
    LLM["Ollama / Local LLM"]
    MCP["MCP Client"]
    Tools["Python Tool Registry"]
    PG["Pg Airman MCP"]
    BI["Superset MCP"]
    DB[("PostgreSQL")]
    SS["Apache Superset"]
    EXT["External APIs"]
    Output["Structured Analysis and Evidence"]

    UI --> API
    API --> Router
    Router --> ASK
    Router --> INV
    ASK --> Analyst
    INV --> Analyst
    Router <--> LLM
    Analyst <--> LLM
    Analyst <--> MCP
    Analyst <--> Tools
    MCP <--> PG
    MCP <--> BI
    PG <--> DB
    BI <--> SS
    Tools <--> EXT
    Analyst --> Output
    Output --> API
```

The application accesses analytical data through MCP rather than
connecting directly to PostgreSQL or the Superset REST API.

Ollama provides a separate model inference interface. External
Python functions demonstrate an additional mechanism for extending
the agent's capabilities.

## Documentation

- [Architecture and design decisions](docs/architecture.md)
- [Installation and deployment guide](docs/deployment.md)
- [Testing and validation](docs/testing.md)
- [Visual walkthrough](docs/demo.md)

## Analytical workflows

### ASK — Natural language data exploration

Designed for direct analytical questions.

Example:

> What is the employee attrition rate for employees who work
> overtime compared with those who do not?

The agent discovers relevant metadata, generates SQL, executes
the query through MCP and synthesizes an answer supported by
the returned evidence.

### INVESTIGATE — Iterative analytical investigation

Designed for broader questions requiring multiple analytical steps.

Example:

> Why are employees leaving the company? Identify the factors
> most strongly associated with employee attrition.

The workflow can establish a baseline, explore potential factors,
evaluate the sufficiency of collected evidence and request
additional analytical operations when necessary.

Findings represent observed associations, not automatically
established causal relationships.

![Evidence-based investigation](docs/images/investigation-results.png)

## Evidence and operational observability

The application exposes the operational steps performed during
an analytical request:

- Selected analytical strategy.
- Tool discovery and invocation.
- Generated SQL and tool arguments.
- Tool execution results and errors.
- Execution timing.
- Evidence supporting the final response.

Structured outputs distinguish answers, facts, observations,
hypotheses, recommendations and visualizations.

Evidence references provide traceability to tool results.
Structural validation does not guarantee that every analytical
interpretation is semantically correct.

Operational traces do not expose private model chain-of-thought.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | HTML, CSS, JavaScript, Chart.js |
| Application | Python 3.12, Flask |
| Agent orchestration | Explicit Python workflows |
| Model inference | Ollama, Qwen3 8B |
| Tool integration | Model Context Protocol |
| Relational database | PostgreSQL 17 |
| Database MCP | Pg Airman MCP |
| Business Intelligence | Apache Superset and native MCP |
| SQL validation | SQLGlot |
| Infrastructure | Podman / Docker Compose |
| Testing | Python unittest, Node.js and integration scripts |

## Quick start

### Prerequisites

- Git.
- Python 3.12 with pip and venv.
- Podman with a Compose provider, or Docker Compose.
- Ollama.
- Sufficient memory and disk space for the local language model.

The current implementation has been validated using macOS,
Podman and Python 3.12.

### 1. Clone the repository

```bash
git clone --recurse-submodules \
  https://github.com/jrequejoTovar/ai-data-analyst.git

cd ai-data-analyst
```

For an existing clone:

```bash
git submodule update --init --recursive
```

### 2. Configure the environment

```bash
cp .env.example .env
chmod 600 .env
```

Edit `.env` and replace both database password placeholders
with independently generated secure passwords.

For example, generate each password separately using:

```bash
openssl rand -hex 24
```

Hexadecimal passwords avoid connection URI escaping issues.

Review the configured ports and PostgreSQL volume name before
starting the containers. Never commit the `.env` file.

### 3. Start PostgreSQL and MCP

```bash
podman compose up -d --build
```

Alternatively:

```bash
docker compose up -d --build
```

On first initialization of an empty volume, PostgreSQL creates
the schema, loads the educational employee dataset, adds column
metadata and configures the restricted MCP database role.

### 4. Prepare Ollama

Start Ollama if it is not already running.

```bash
ollama pull qwen3:8b
ollama list
```

The default model can be changed through `.env`.

### 5. Install Python dependencies

From the repository root:

```bash
python3 -m venv .venv
source .venv/bin/activate

python -m pip install -r app/requirements.lock.txt
python -m pip check
```

### 6. Start the application

```bash
python app/app.py
```

Open:

http://127.0.0.1:5002

Try asking:

> How many employees are in the dataset?

The bundled demonstration dataset contains 12,029 employee records.

## Optional Apache Superset integration

Apache Superset is an independently managed, optional deployment.
It is not started by the project's Compose configuration.

The application connects to Superset through its native MCP server.

The MCP endpoint and permitted database ID are configurable:

```dotenv
SUPERSET_MCP_URL=http://localhost:5008/mcp
SUPERSET_DATABASE_ID=2
```

The database ID must correspond to an authorized database in the
target Superset instance.

Once the MCP service is available, select Superset in the
application's Admin interface.

![Apache Superset integration](docs/images/superset-query.png)

## Extending the agent

The project demonstrates two complementary tool integration
mechanisms:

1. MCP tools for database and BI operations.
2. Explicit Python functions registered as callable tools.

The external tool registry in `app/tools.py` includes an example
integration with the Nager.Date public holidays API.

This illustrates how an agent can combine analytical data access
with additional external information.

## Testing

Run the deterministic regression suite from the repository root:

```bash
PYTHONPATH=app python -m unittest discover \
  -s app/test \
  -p "test_regression.py" \
  -v
```

The Python regression suite contains 22 tests covering:

- Router response parsing.
- SQL validation.
- MCP error handling.
- Flask routes and configuration.

The JavaScript regression suite contains 26 tests.

Run it using Node.js 24:

    node --test app/test/test_charts.cjs

Coverage includes chart specification inference,
percentage units, categorical grouping, ambiguous
dimensions and preservation of analytical values.

Both suites comprise 48 deterministic regression tests
and require no running PostgreSQL, MCP or Ollama services.

Integration checks:

```bash
python app/test/test_clients.py
python app/test/test_mcp.py
python app/test/test_agent.py
```

Optional Superset MCP discovery:

```bash
python app/test/test_superset_mcp.py
```

Integration tests require the corresponding services to be running.

Passing these tests demonstrates functional behavior and response
structure, not comprehensive analytical accuracy or production
readiness.

## Repository structure

```text
ai-data-analyst/
├── app/
│   ├── app.py
│   ├── agents.py
│   ├── prompts_store.py
│   ├── structured_output.py
│   ├── mcp_client.py
│   ├── ollama_client.py
│   ├── tools.py
│   ├── requirements.txt
│   ├── requirements.lock.txt
│   ├── web_app/
│   └── test/
├── database/
│   ├── data/
│   └── init/
├── infrastructure/
│   └── postgres-mcp/
├── pg-airman-mcp/
├── docs/
├── compose.yaml
├── .env.example
├── LICENSE
└── NOTICE.md
```

## Security and limitations

AI Data Analyst is an educational proof of concept, not a
production-ready enterprise analytics platform.

Implemented controls include:

- Externalized database credentials.
- SCRAM-SHA-256 PostgreSQL authentication.
- Restricted PostgreSQL MCP execution mode.
- Read-only database role and restricted privileges.
- Application-level tool allowlists.
- SQL validation for Superset queries.
- Loopback-bound local service ports.
- Flask debug mode disabled by default.

Production deployment would require additional authentication,
authorization, data governance, resource controls, monitoring,
model evaluation and infrastructure hardening.

The local application and MCP endpoints must not be exposed
directly to the public Internet.

Local-first inference does not imply fully offline operation:
the frontend uses external CDN resources and the example
holiday tool requires an external API.

The educational dataset is based on a pre-existing sample,
extended with synthetic attributes. Its original provenance
and redistribution terms remain to be verified.

## Author and license

**Jaime Requejo Tovar**

Independent personal educational project.

- [LinkedIn](https://www.linkedin.com/in/jaimerequejotovar/)
- [GitHub](https://github.com/jrequejoTovar)

Original source code and documentation are licensed under MIT.

The personal logo, educational dataset and third-party
components are subject to separate terms.

See [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md).

This project does not represent an official product or
endorsement of IE University or HCLSoftware.
