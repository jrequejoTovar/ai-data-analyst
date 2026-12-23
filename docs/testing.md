# AI Data Analyst — Testing and Validation

## 1. Validation objectives

The validation strategy evaluates the application across
multiple architectural layers:

- Infrastructure and deployment reproducibility.
- Database authentication and authorization.
- MCP protocol connectivity.
- Language model integration.
- Analytical workflow orchestration.
- Structured output validation.
- Evidence traceability.
- Web application functionality.

The objective is to demonstrate functional correctness
within a controlled educational environment.

The current validation does not constitute production
certification or comprehensive analytical accuracy testing.

## 2. Validated environment

| Component | Validated version |
|---|---|
| Operating system | macOS |
| Python | 3.12.8 |
| Podman | 5.7.0 |
| podman-compose | 1.5.0 |
| PostgreSQL | 17.11 |
| Flask | 3.1.3 |
| MCP Python SDK | 2.4.1 |
| Ollama Python SDK | 0.6.5 |
| Ollama server | 0.40.19 |
| SQLGlot | 30.41.0 |
| Language model | qwen3:8b |

The complete Python dependency snapshot is available in:

app/requirements.lock.txt

The Pg Airman MCP upstream source is pinned through
a Git submodule.

Validation was performed in December 2026.

## 3. Test strategy

The project combines deterministic automated tests,
integration scripts and manual functional validation.

```mermaid
flowchart BT
    Infrastructure["Infrastructure and Database"]
    Security["Authentication and Authorization"]
    Protocol["MCP Protocol Integration"]
    Model["LLM and Tool Calling"]
    Regression["Deterministic Regression Tests"]
    Workflow["Analytical Workflows"]
    UI["Web Interface and Visualization"]

    Infrastructure --> Security
    Security --> Protocol
    Protocol --> Model
    Model --> Workflow
    Regression --> Workflow
    Workflow --> UI
```

Each layer addresses different failure modes.

Deterministic tests are separated from model-dependent
tests because LLM responses and tool selection may vary
between executions.

## 4. Deterministic regression suite

The regression suites use Python's unittest framework
and the native Node.js test runner.

It does not require running PostgreSQL, MCP or Ollama
services.

Run from the repository root with the Python virtual
environment activated:

```bash
PYTHONPATH=app python -m unittest discover \
  -s app/test \
  -p "test_regression.py" \
  -v
```

### 4.1 Test coverage

| Test category | Number of tests |
|---|---:|
| Router response parsing | 6 |
| SQL validation | 6 |
| MCP result and error handling | 4 |
| Flask application smoke tests | 6 |
| JavaScript visualization regression tests | 26 |
| **Total** | **48** |

### 4.2 Router response parsing

The tests cover:

- Valid JSON routing decisions.
- JSON enclosed in Markdown code fences.
- JSON surrounded by explanatory text.
- Missing routing explanations.
- Unsupported analytical strategies.
- Invalid JSON responses.

These tests validate response parsing independently
of the language model's classification accuracy.

### 4.3 SQL validation

The tests exercise the application-level SQL validation
used by the Superset integration.

Coverage includes permitted SELECT statements and
rejection of unsupported or potentially unsafe operations.

These tests validate selected application rules.

They do not establish that SQL parsing alone provides
a complete database security boundary.

### 4.4 MCP result handling

The tests validate the application's interpretation
of MCP tool results and error responses.

This includes errors reported through textual tool
content rather than exclusively through protocol-level
error flags.

This distinction is important because an MCP operation
may return a successful protocol response containing
an application-level error.

### 4.5 Flask application smoke tests

The tests cover:

- Main application routes.
- Administration interface.
- Configured MCP endpoints.
- Analytical source selection.
- Rejection of invalid source identifiers.
- Rejection of empty analytical questions.

These tests use Flask's test client and do not require
a running HTTP server.

### 4.6 Regression results

The latest recorded regression execution completed
successfully:

```text
Ran 22 tests in 0.034s

OK
```

All 22 tests also passed in a newly created Python
virtual environment installed from the dependency
lock file.

Execution time is environment-dependent.

The number of passing tests is not a measurement
of overall source-code coverage.

### 4.7 JavaScript visualization regression tests

Run from the repository root:

    node --test app/test/test_charts.cjs

The suite was validated using Node.js 24.5.0.

Coverage includes:

- Progressive chart specification inference.
- Metric and categorical dimension selection.
- Explicit percentage axis units.
- Grouped bar chart construction.
- Preservation of original analytical values.
- Missing categorical combinations.
- Detection of ambiguous grouping dimensions.

Recorded result: 26 tests passed, zero failures.

Combined with the 22 Python tests, the project has
48 passing deterministic regression tests.

These tests do not require running analytical services
and do not replace browser-based end-to-end testing.

## 5. Integration test inventory

The repository includes standalone integration
and diagnostic scripts.

| Script | Validation objective |
|---|---|
| test_clients.py | Application MCP and Ollama client connectivity |
| test_mcp.py | Direct MCP protocol, metadata and SQL execution |
| test_ollama.py | Basic language model connectivity |
| test_tool_calling.py | LLM function-calling interaction |
| test_external_tools.py | External Python tool execution |
| test_external_tools_calling.py | LLM integration with external tools |
| test_superset_mcp.py | Native Superset MCP tool discovery |
| test_agent.py | End-to-end INVESTIGATE response structure |
| test_regression.py | Deterministic application regression tests |

Most integration scripts provide diagnostic output.

They should not all be interpreted as assertion-based
automated regression tests.

Not every standalone diagnostic script was rerun
during the current validation cycle.

## 6. Integration test execution

Activate the Python environment:

```bash
source .venv/bin/activate
```

Ensure the services required by each test are running.

### 6.1 Application client connectivity

```bash
python app/test/test_clients.py
```

The validated PostgreSQL application client exposes
four permitted MCP tools:

```text
list_schemas
list_objects
get_object_details
execute_sql
```

The test also sends a basic request to the configured
Ollama instance.

Both client integrations were successfully exercised.

### 6.2 Direct PostgreSQL MCP validation

```bash
python app/test/test_mcp.py
```

The direct MCP test validates:

- Session initialization.
- Server tool discovery.
- Database schema discovery.
- Database object discovery.
- Employee table metadata retrieval.
- SQL execution.

The validated employee count was:

```text
12029
```

The server exposes more tools than the application
permits through its client-side allowlist.

Application tool filtering is distinct from server-side
authorization.

### 6.3 Additional diagnostic scripts

From the repository root:

```bash
PYTHONPATH=app python app/test/test_ollama.py

PYTHONPATH=app python app/test/test_tool_calling.py

PYTHONPATH=app python app/test/test_external_tools.py

PYTHONPATH=app python app/test/test_external_tools_calling.py
```

External tool tests require outbound HTTPS access.

Model-dependent tests may produce different results
between executions.

These scripts are available for additional diagnostics;
their successful execution is not claimed for every
script in the current validation cycle.

### 6.4 End-to-end agent test

```bash
PYTHONPATH=app python app/test/test_agent.py
```

The test executes an employee attrition investigation
using PostgreSQL as the analytical data source.

It checks the presence and types of the structured
response fields:

- mode
- analysis
- evidence
- trace

The analysis includes answer, facts, observations,
hypotheses, recommendations and visualizations.

These assertions validate response structure rather
than the correctness of every analytical conclusion.

## 7. Infrastructure validation

Infrastructure validation was performed against both
an existing PostgreSQL volume and newly initialized
test volumes.

| Validation | Recorded result |
|---|---|
| PostgreSQL MCP container build | Passed |
| Upstream submodule configuration | Verified |
| PostgreSQL fresh initialization | Passed |
| Employee dataset import | 12,029 records |
| Column metadata initialization | Verified |
| Restricted analytical role creation | Passed |
| Existing PostgreSQL volume reuse | Passed |
| PostgreSQL MCP startup | Passed |
| MCP database connectivity | Passed |
| Python lock-file installation in a fresh environment | Passed |
| Regression suite in a fresh environment | 22 passed |

Fresh database initialization was tested independently
of the existing development database.

A complete clean-clone deployment on a separate machine
has not yet been validated.

## 8. Security validation

### 8.1 PostgreSQL authentication

The validation included:

- SCRAM-SHA-256 password storage.
- SCRAM-SHA-256 local and host authentication.
- Successful authentication with valid credentials.
- Rejection of invalid credentials.
- Rejection of previously rotated credentials.

The authentication configuration was validated against
both the existing database and a fresh initialization,
as applicable.

### 8.2 Database authorization

The analytical role was verified to have no
administrative database privileges.

| Permission | Validated result |
|---|---|
| Superuser | Denied |
| Create database | Denied |
| Create role | Denied |
| Replication | Denied |
| Bypass row-level security | Denied |
| SELECT on employees | Allowed |
| INSERT on employees | Denied |
| UPDATE on employees | Denied |
| DELETE on employees | Denied |
| TRUNCATE on employees | Denied |
| CREATE in public schema | Denied |
| Temporary table creation privilege | Denied |

The analytical role also defaults to read-only
transactions.

A direct database test explicitly switched a transaction
to read-write mode and attempted an UPDATE.

PostgreSQL rejected the operation because the analytical
role did not possess the required table privilege.

This demonstrates that database authorization remains
effective independently of the default transaction mode.

### 8.3 MCP restricted execution

The PostgreSQL MCP service was started in restricted mode.

A permitted analytical query returned:

```text
current_user: ai_analyst
read_only: on
total_employees: 12029
```

An attempted UPDATE through MCP was rejected.

The rejection was returned as textual error content,
illustrating the importance of inspecting tool results
rather than relying only on protocol error flags.

### 8.4 Container and network configuration

The validation confirmed:

- PostgreSQL published on 127.0.0.1:5432.
- PostgreSQL MCP published on 127.0.0.1:8001.
- MCP container running as a non-root user.
- Restricted container build context.
- No targeted secret files found in the inspected
  final MCP container filesystem.

The final filesystem inspection does not constitute
a comprehensive image-layer or supply-chain security audit.

The MCP service remains intended for trusted local use.

## 9. Analytical routing validation

The Router Agent was manually evaluated using eight
representative analytical questions.

The sample contained:

- Four direct analytical questions.
- Four broader investigative questions.

All eight questions were classified into the expected
ASK or INVESTIGATE workflow.

| Metric | Recorded result |
|---|---:|
| Questions evaluated | 8 |
| Expected classifications | 8 |
| Observed classification accuracy | 100% |
| Mean classification time | Approximately 3.73 seconds |

This is a small functional sample.

It is not a statistically representative benchmark
of routing accuracy.

## 10. ASK workflow validation

### 10.1 Employee count

Question:

> How many employees are in the database?

The workflow successfully performed metadata discovery
and SQL execution.

Recorded results:

| Metric | Result |
|---|---|
| Employee count | 12,029 |
| Evidence items | 1 |
| Tool calls | 3 |
| LLM loop duration | Approximately 20.8 seconds |

The final numerical answer was associated with
the evidence returned by PostgreSQL.

### 10.2 Overtime and employee attrition

The workflow was also exercised using a comparative
question concerning overtime and attrition.

Recorded query results:

| Overtime | Employees | Employees who left | Attrition rate |
|---|---:|---:|---:|
| No | 8,406 | 1,195 | 14.22% |
| Yes | 3,623 | 1,322 | 36.49% |

The application generated:

- A comparative analytical answer.
- Evidence-backed findings.
- A bar chart specification.

During execution, an initial SQL operation failed.

The model subsequently generated a corrected query
and obtained the analytical results.

The failed operation remained visible in the operational
trace but was excluded from the analytical evidence ledger.

The LLM execution loop took approximately 72.7 seconds
in the recorded run.

The result demonstrates an observed association between
overtime and attrition in the educational dataset.

It does not establish a causal relationship.

## 11. INVESTIGATE workflow validation

The investigation workflow was exercised using
an employee attrition question.

> Why are employees leaving the company?
> Identify the factors most strongly associated
> with employee attrition.

The recorded execution included:

- Metadata discovery.
- Baseline attrition analysis.
- Business unit comparisons.
- Job role comparisons.
- Tenure comparisons.
- Monthly rate comparisons.
- Evidence sufficiency evaluation.
- Structured analytical synthesis.

### 11.1 Recorded execution

| Metric | Result |
|---|---:|
| Employee records | 12,029 |
| Employees who left | 2,517 |
| Overall attrition rate | 20.92% |
| Discovery operations | 3 |
| Analytical SQL operations | 5 |
| Evidence items | 5 |
| Operational trace items | 8 |
| Facts | 5 |
| Observations | 2 |
| Visualizations | 2 |
| Recorded execution duration | Approximately 170 seconds |

### 11.2 Evidence evaluation

The evaluator classified the collected evidence
as sufficient in the recorded execution.

The workflow therefore proceeded directly to
structured analytical synthesis.

The additional evidence-gathering branch is implemented
but was not exercised in this particular execution.

A dedicated test for that branch remains outstanding.

### 11.3 Analytical limitations observed

The investigation identified relevant associations
but did not exhaustively explore all available variables.

Some analytical dimensions were redundant.

The generated response also demonstrated that
metadata interpretation and presentation choices
require human review.

These observations illustrate the limitations of
LLM-selected analytical operations and LLM-based
evidence sufficiency evaluation.

The results should not be interpreted as a complete
statistical explanation of employee attrition.

## 12. Web application validation

The browser interface was manually exercised to verify:

- Analytical question submission.
- Automatic workflow selection.
- Investigation progress presentation.
- Final structured analytical results.
- Evidence and operational trace presentation.
- Chart rendering.
- Administration interface.
- PostgreSQL and Superset source selection.

The interface was observed rendering charts generated
from analytical evidence.

A separate browser-based INVESTIGATE execution
completed successfully.

Additional browser validation confirmed grouped bar
charts, explicit percentage units, source indicators
and workflow-specific progress and completion labels.

A subsequent INVESTIGATE demonstration completed with
nine evidence items in approximately 334 seconds.

![Investigation results](images/investigation-results.png)

Manual browser validation is not equivalent to
automated frontend end-to-end testing.

## 13. Apache Superset validation

The optional native Superset MCP integration was
exercised against an independently deployed
Apache Superset environment.

A browser-based metadata exploration successfully
retrieved information about available BI objects.

The integration demonstrated:

- Selection of Superset as the analytical source.
- Communication with its native MCP service.
- BI metadata exploration.
- Presentation of evidence-backed results.

A subsequent browser demonstration retrieved an
online retail record count of 541,910 through Superset.

![Superset analytical query](images/superset-query.png)

This demonstrates an analytical query execution, not
comprehensive SQL compatibility or independent
verification of the returned count.

The following remain outside the confirmed
validation scope:

- Comprehensive and systematic Superset SQL execution testing.
- Superset authorization boundary testing.
- Comprehensive dataset and chart operations.
- Cross-version compatibility testing.

The exact Superset version used in the demonstration
has not yet been recorded in this document.

## 14. Performance interpretation

The recorded execution times are illustrative
observations from a local development environment.

| Operation | Recorded duration |
|---|---:|
| Router classification, mean of 8 questions | 3.73 seconds |
| ASK employee count, LLM loop | 20.8 seconds |
| ASK overtime comparison, LLM loop | 72.7 seconds |
| INVESTIGATE attrition execution | Approximately 170 seconds |

These measurements use different execution boundaries
and should not be treated as directly comparable
end-to-end benchmarks.

Performance depends on:

- Model size and architecture.
- Available CPU, GPU and memory.
- Prompt and context size.
- Number of tool calls.
- Query execution time.
- Model-generated analytical strategy.
- Structured output generation.

No systematic latency, throughput, concurrency or
resource consumption benchmark has been performed.

## 15. Reproducibility validation

A new Python virtual environment was created using
the dependency lock file.

The validation included:

1. Installation of the locked Python dependencies.
2. Execution of the deterministic regression suite.
3. Application MCP connectivity.
4. Ollama client connectivity.

All 22 regression tests passed.

The existing MCP and Ollama services were reused
for the client connectivity checks.

This validates Python environment reproducibility
on the tested development platform.

It does not establish cross-platform reproducibility
or complete infrastructure reproducibility on
an independent machine.

### 15.1 Continuous integration

The repository includes an automated regression workflow
implemented using GitHub Actions.

Workflow definition:

    .github/workflows/ci.yml

The workflow runs automatically on pushes and pull
requests targeting the main branch.

Manual execution is also supported.

| Component | Configuration |
|---|---|
| CI platform | GitHub Actions |
| Runner | Ubuntu |
| Python runtime | 3.12 |
| JavaScript runtime | Node.js 24 |
| Python regression tests | 22 |
| JavaScript regression tests | 26 |
| Total deterministic tests | 48 |
| Repository permissions | Read-only |
| Analytical service dependencies | None |

Two independent jobs execute the Python and JavaScript
regression suites.

Python dependencies are installed from the version-locked
requirements file and checked for dependency consistency.

The JavaScript suite uses the native Node.js test runner.

#### Recorded CI validation

| Execution | Commit | Result | Duration |
|---|---|---|---|
| First execution | e7d6e7b | Success | 43 seconds |
| Second execution | 31142f5 | Success | 20 seconds |

The second execution used GitHub Actions versions
with native Node.js 24 runtime support.

Both regression jobs completed successfully, with
no warnings displayed in the second execution summary.

These results demonstrate successful automated
regression execution on an independent Linux environment.

They do not establish full cross-platform deployment
compatibility or end-to-end analytical correctness.

PostgreSQL, MCP, Superset and Ollama integration tests
remain outside the automated CI workflow.

The current workflow reports regression failures but
does not itself enforce branch protection.

[GitHub Actions execution history](https://github.com/jrequejoTovar/ai-data-analyst/actions)

## 16. Known validation gaps

The following areas require additional engineering
or validation:

| Area | Outstanding work |
|---|---|
| Analytical accuracy | Independent reference queries and expected-answer datasets |
| Evidence evaluation | Dedicated additional-evidence branch tests |
| Statistical validity | Independent verification of analytical conclusions |
| Superset | Complete SQL and authorization validation |
| Model compatibility | Comparative testing across alternative LLMs |
| Performance | Repeatable latency and throughput benchmarks |
| Frontend | Automated browser-based regression tests |
| Security | Independent penetration and dependency security testing |
| Container security | Image-layer and supply-chain security analysis |
| Persistence | Tested database backup restoration |
| Portability | Independent clean-clone and cross-platform deployment |
| Governance | Dataset provenance and redistribution rights |

These limitations are consistent with the educational
proof-of-concept scope of the project.

## 17. Validation summary

The current validation demonstrates:

- Functional PostgreSQL and MCP integration.
- Restricted database access.
- Reproducible Python dependency installation.
- Adaptive analytical workflow selection.
- Successful ASK and INVESTIGATE executions.
- Structured evidence-backed analytical responses.
- Operational trace presentation.
- Dynamic chart rendering.
- Optional Superset metadata discovery and analytical query execution.
- Successful execution of 48 deterministic regression tests.
- Automated regression validation using GitHub Actions on Ubuntu.

The application demonstrates the architectural patterns
required to build LLM-powered analytical applications.

It does not claim comprehensive analytical correctness,
production security or enterprise operational readiness.

---

[Architecture](architecture.md) |
[Deployment guide](deployment.md) |
[Project overview](../README.md)
