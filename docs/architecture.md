# AI Data Analyst — Architecture

## 1. Architectural objectives

AI Data Analyst is an educational proof of concept designed
to demonstrate the architectural patterns involved in connecting
Large Language Models to enterprise data.

The main design objectives are:

- Decouple model inference from analytical data access.
- Standardize data access through MCP.
- Adapt analytical workflows to the user's question.
- Use database metadata to support SQL generation.
- Associate analytical findings with retrieved evidence.
- Expose operational execution steps to the user.
- Demonstrate agent orchestration without high-level frameworks.
- Support independently deployed infrastructure components.

The architecture prioritizes educational clarity and
experimentation over production-scale complexity.

## 2. System architecture

```mermaid
flowchart TB
    Browser["Web Browser"]

    subgraph Application["Application Layer"]
        Flask["Flask Application"]
        Router["Router Agent"]
        Analyst["Data Analyst Agent"]
        Prompts["Prompt Store"]
        Validator["Structured Output Validation"]
        Registry["External Tool Registry"]
        MCPClient["MCP Client"]
        OllamaClient["Ollama Client"]
    end

    subgraph Inference["Model Inference"]
        Ollama["Ollama"]
        Model["Qwen3 8B / Configurable Model"]
    end

    subgraph Data["Analytical Data Sources"]
        PGMCP["Pg Airman MCP"]
        PostgreSQL[("PostgreSQL 17")]
        BIMCP["Superset Native MCP"]
        Superset["Apache Superset"]
    end

    External["External REST APIs"]

    Browser <-->|HTTP / NDJSON| Flask
    Flask --> Router
    Flask --> Analyst
    Router --> OllamaClient
    Analyst --> OllamaClient
    Analyst --> Prompts
    Analyst --> Validator
    Analyst --> Registry
    Analyst --> MCPClient
    OllamaClient <--> Ollama
    Ollama --> Model
    MCPClient <-->|MCP| PGMCP
    MCPClient <-->|MCP| BIMCP
    PGMCP <--> PostgreSQL
    BIMCP <--> Superset
    Registry <-->|HTTPS| External
```

The application does not connect directly to PostgreSQL
or to the native Superset REST API.

Data discovery and analytical operations are mediated by
the corresponding MCP server.

Model inference uses the Ollama API independently of MCP.

## 3. Application components

| Component | Responsibility |
|---|---|
| `app.py` | HTTP endpoints, source selection and streaming responses |
| `agents.py` | Routing, analytical orchestration, tool execution and evidence evaluation |
| `prompts_store.py` | Analytical instructions and prompt templates |
| `structured_output.py` | Structured response parsing and validation |
| `mcp_client.py` | MCP connectivity, tool restrictions and result handling |
| `ollama_client.py` | Communication with the configured language model |
| `tools.py` | Explicit registry of external Python tools |
| `web_app/` | Interactive interface, charts and operational trace presentation |

The implementation deliberately avoids high-level agent
orchestration frameworks.

The execution loops, tool handling, prompts and evidence
processing are implemented explicitly in Python.

## 4. Adaptive analytical orchestration

The application implements two analytical workflows:

- ASK: direct analytical questions.
- INVESTIGATE: iterative analytical investigations.

A Router Agent classifies the user's question and returns
a structured routing decision.

```mermaid
flowchart TD
    Question["User Question"]
    Router["Router Agent"]
    Decision{"Analytical Strategy"}
    ASK["ASK"]
    Investigate["INVESTIGATE"]
    Result["Structured Analytical Response"]

    Question --> Router
    Router --> Decision
    Decision -->|Direct analytical question| ASK
    Decision -->|Exploratory investigation| Investigate
    ASK --> Result
    Investigate --> Result
```

The Router Agent uses the configured language model to
select the strategy and provide a short routing explanation.

This explanation is an operational classification result,
not the model's private chain-of-thought.

The routing decision is validated before execution.

## 5. ASK workflow

ASK is intended for questions that can be answered through
a relatively direct sequence of analytical operations.

Examples:

- How many employees are in the dataset?
- What is the overall employee attrition rate?
- How does attrition differ between overtime groups?

```mermaid
flowchart TD
    Start["Question"]
    Tools["Discover Available Tools"]
    Model["LLM Tool Selection"]
    Call{"Tool Call Required?"}
    Execute["Execute Permitted Tool"]
    Result["Return Tool Result to LLM"]
    Evidence["Build Evidence Ledger"]
    Synthesis["Generate Structured Answer"]
    Validation["Validate Output"]
    Response["Return Response"]

    Start --> Tools
    Tools --> Model
    Model --> Call
    Call -->|Yes| Execute
    Execute --> Result
    Result --> Model
    Call -->|No| Evidence
    Evidence --> Synthesis
    Synthesis --> Validation
    Validation --> Response
```

The tool execution loop allows the model to discover metadata,
generate queries, inspect results and request further operations.

Iteration limits constrain the execution process.

Successful analytical tool results are collected as evidence
for the final synthesis.

When no analytical evidence is available, metadata discovery
results can support a descriptive response.

## 6. INVESTIGATE workflow

INVESTIGATE is designed for broader questions that require
multiple analytical operations.

Example:

> Why are employees leaving the company? Identify the
> factors most strongly associated with employee attrition.

The workflow encourages the model to establish a baseline,
explore relevant factors and evaluate the collected evidence.

```mermaid
flowchart TD
    Question["Investigation Question"]
    Discovery["Metadata Discovery"]
    Investigation["Initial Analytical Investigation"]
    Ledger["Evidence Ledger"]
    Evaluation["Evidence Sufficiency Evaluation"]
    Decision{"Additional Evidence Needed?"}
    Additional["Additional Analytical Operations"]
    Updated["Updated Evidence Ledger"]
    Synthesis["Structured Analytical Synthesis"]
    Validation["Output and Evidence Reference Validation"]
    Response["Investigation Results"]

    Question --> Discovery
    Discovery --> Investigation
    Investigation --> Ledger
    Ledger --> Evaluation
    Evaluation --> Decision
    Decision -->|Yes| Additional
    Additional --> Updated
    Updated --> Synthesis
    Decision -->|No| Synthesis
    Synthesis --> Validation
    Validation --> Response
```

### 6.1 Initial investigation

The model is instructed to:

1. Establish an analytical baseline.
2. Identify relevant variables and dimensions.
3. Execute analytical queries.
4. Compare groups and observed patterns.
5. Collect evidence for subsequent evaluation.

The analytical operations are selected dynamically by
the language model rather than implemented as a fixed
sequence of SQL queries.

### 6.2 Evidence evaluation

An evaluation step receives the investigation summary
and collected evidence.

Its purpose is to assess whether the available information
is sufficient to address the original question.

If the evaluator identifies gaps, the workflow can execute
an additional bounded evidence-gathering phase.

The current implementation performs a limited evaluation
cycle rather than an unrestricted recursive investigation.

The evaluator is LLM-based and does not constitute an
independent statistical or factual verification system.

### 6.3 Analytical interpretation

The workflow distinguishes observed associations from
hypotheses and recommendations.

For example, a higher attrition rate among employees
working overtime is an observed association.

It does not establish that overtime causes attrition.

Human validation remains necessary.

## 7. Metadata-driven analytics

Database metadata provides context for SQL generation.

The educational PostgreSQL database includes:

- A structured employee table.
- 12,029 employee records.
- Column names and data types.
- Column-level semantic descriptions.
- Database schema and index information.

The PostgreSQL MCP server exposes metadata discovery tools.

```mermaid
flowchart LR
    Metadata["PostgreSQL Metadata"]
    MCP["MCP Discovery Tools"]
    Context["LLM Analytical Context"]
    SQL["Generated SQL"]
    Result["Query Results"]

    Metadata --> MCP
    MCP --> Context
    Context --> SQL
    SQL --> Result
```

Column descriptions help the model interpret business
attributes such as tenure, overtime, job satisfaction,
performance and attrition.

The implementation does not require a separate knowledge
graph, vector database or comprehensive semantic layer.

This is an intentional design choice for the educational
scope of the project.

## 8. Tool integration architecture

The application demonstrates two complementary approaches
to integrating tools with an LLM.

### 8.1 MCP tools

The PostgreSQL integration dynamically discovers tools
exposed by Pg Airman MCP.

The application restricts the available tools to:

| Tool | Purpose |
|---|---|
| `list_schemas` | Discover database schemas |
| `list_objects` | Discover database objects |
| `get_object_details` | Retrieve object and column metadata |
| `execute_sql` | Execute permitted analytical SQL |

The Superset integration uses an adapter that exposes
a controlled analytical tool interface to the agent.

It supports discovery of databases and datasets,
metadata retrieval and SQL execution.

The adapter translates agent operations into the
corresponding native Superset MCP calls.

### 8.2 External Python tools

Additional tools can be implemented directly in Python.

Each registered tool contains:

1. A Python implementation.
2. An Ollama-compatible function declaration.
3. An explicit registry entry.

The included example retrieves public holidays through
the Nager.Date REST API.

This demonstrates how an analytical agent can combine
database information with external contextual information.

External API execution requires network connectivity.

### 8.3 Tool execution loop

```mermaid
sequenceDiagram
    participant A as Data Analyst Agent
    participant L as Ollama
    participant T as Tool Adapter
    participant D as Data Source

    A->>L: Question, instructions and tool declarations
    L-->>A: Proposed tool call
    A->>T: Validate and execute tool
    T->>D: Analytical operation
    D-->>T: Result
    T-->>A: Tool result
    A->>L: Tool result and conversation context
    L-->>A: Additional tool call or response
```

The application controls tool availability and execution.

The language model proposes operations but does not
receive unrestricted access to the database or Python runtime.

Execution traces retain successful operations and errors.

Repeated operations are detected to reduce redundant
tool execution.

## 9. Evidence architecture

The evidence ledger is constructed from eligible successful
tool execution results.

Each evidence item receives an identifier that can be
referenced by the structured analytical response.

```mermaid
flowchart LR
    Trace["Operational Tool Trace"]
    Filter["Evidence Selection"]
    Ledger["Evidence Ledger"]
    Synthesis["LLM Synthesis"]
    Validation["Reference Validation"]
    UI["Answer, Findings and Charts"]

    Trace --> Filter
    Filter --> Ledger
    Ledger --> Synthesis
    Synthesis --> Validation
    Validation --> UI
```

The operational trace and evidence ledger serve different
purposes.

| Operational trace | Evidence ledger |
|---|---|
| Records tool execution activity | Contains selected successful results |
| Includes errors and skipped operations | Excludes failed and skipped operations |
| Supports troubleshooting | Supports analytical synthesis |
| Exposes execution timing | Provides evidence identifiers |

The final response can reference evidence identifiers
such as `ev_1` and `ev_2`.

These references connect analytical statements to the
results returned by executed tools.

They do not automatically prove that a statement is a
correct interpretation of the underlying evidence.

## 10. Structured analytical outputs

The application uses a structured analytical response
rather than relying exclusively on unstructured text.

The conceptual response model is:

```json
{
  "mode": "investigate",
  "analysis": {
    "answer": "...",
    "facts": [],
    "observations": [],
    "hypotheses": [],
    "recommendations": [],
    "visualizations": []
  },
  "evidence": [],
  "trace": []
}
```

The analytical categories distinguish:

| Category | Purpose |
|---|---|
| Answer | Main analytical response |
| Facts | Data-grounded statements |
| Observations | Patterns identified in the evidence |
| Hypotheses | Possible explanations requiring validation |
| Recommendations | Suggested actions or further analysis |
| Visualizations | Chart specifications associated with evidence |

The application validates the structured response and
can request a repair when parsing fails.

Grounding checks validate evidence references for facts
and observations and perform basic checks on visualization
fields.

These checks are structural and reference-based.

They do not provide comprehensive semantic fact-checking,
statistical validation or causal inference.

## 11. Operational observability

The Flask application streams operational events to the
browser using newline-delimited JSON (NDJSON).

```mermaid
sequenceDiagram
    participant U as Browser
    participant F as Flask
    participant R as Router Agent
    participant A as Data Analyst Agent

    U->>F: Submit analytical question
    F->>R: Classify question
    R-->>F: Selected strategy
    F-->>U: Strategy event
    F->>A: Execute analytical workflow
    A-->>F: Tool execution events
    F-->>U: Stream operational progress
    A-->>F: Structured analytical result
    F-->>U: Final result and evidence
```

The interface presents:

- Analytical strategy.
- Execution progress.
- Tool names and arguments.
- Generated SQL.
- Tool results and errors.
- Execution timing.
- Evidence references.
- Final analytical findings.

This makes the operational behavior of the application
inspectable during teaching and experimentation.

The application exposes tool execution and operational
decisions, not private model chain-of-thought.

The current trace is not a persistent enterprise audit
or distributed tracing platform.

## 12. Visualization architecture

The application separates analytical data retrieval,
visualization specification and chart rendering.

The model proposes structured visualization specifications
associated with analytical evidence rather than generating
arbitrary executable frontend code.

~~~mermaid
flowchart TD
    Evidence["Analytical Evidence"]
    Spec["Visualization Specification"]
    Validation["Field and Reference Checks"]
    Normalize["Chart Specification Normalization"]
    Grouping["Categorical Grouping Detection"]
    Units["Metric and Unit Handling"]
    Chart["Chart.js Rendering"]

    Evidence --> Spec
    Spec --> Validation
    Validation --> Normalize
    Evidence --> Normalize
    Normalize --> Grouping
    Grouping --> Units
    Units --> Chart
~~~

### 12.1 Progressive visualizations

During analytical execution, the frontend can infer
chart specifications from intermediate tool results.

The inference logic examines numeric fields, categorical
dimensions and date-like values to select an appropriate
visual representation.

Chart titles are derived from the selected dimensions
and metrics.

### 12.2 Multidimensional evidence

When repeated categories are present, the visualization
engine attempts to identify an unambiguous secondary
categorical dimension.

Supported grouped bar charts preserve the original
observations without silently aggregating values.

Missing combinations are represented as missing values,
rather than being interpreted as zero.

Ambiguous repeated-category structures may be rejected
instead of producing misleading visualizations.

This mechanism is heuristic and does not constitute
a general multidimensional semantic engine.

![Grouped analytical evidence](images/ask-grouped-chart.png)

### 12.3 Numerical units

Explicit percentage aliases allow percentage units to
be displayed on the relevant chart axis.

The frontend preserves the original numerical scale.
It does not automatically multiply ratios by 100 or
assume that every rate is expressed as a percentage.

### 12.4 Numerical grounding

The investigation and synthesis prompts instruct the
model to obtain derived metrics directly from the
data engine.

For normalized comparisons, analytical queries should
return the numerator, denominator and calculated metric
within the same evidence result.

The evidence evaluator can request additional queries
when the available evidence is insufficient.

The synthesis stage is instructed not to invent missing
values or perform unsupported arithmetic.

These prompt-based controls reduce opportunities for
numerical inconsistencies but do not guarantee
mathematical or semantic correctness.

### 12.5 Visualization limitations

Visualization quality remains dependent on the analytical
query, evidence format and model-generated specification.

Structural validation and deterministic chart tests do
not replace independent analytical verification.

## 13. Security architecture

The implementation includes multiple layers of controls.

| Layer | Implemented control |
|---|---|
| Configuration | Externalized credentials |
| PostgreSQL authentication | SCRAM-SHA-256 |
| Database authorization | Restricted analytical database role |
| PostgreSQL MCP | Restricted execution mode |
| Application | Explicit tool allowlists |
| Superset SQL | Single SELECT validation and permitted database ID |
| Local network | Loopback-bound service ports |
| Flask | Debug disabled by default |

These controls have different responsibilities.

Application-level tool restrictions are not a substitute
for database authorization.

SQL parsing is not a complete security boundary.

Database privileges remain essential for enforcing
read-only analytical access.

The optional Superset deployment must enforce appropriate
permissions independently.

The local application and MCP endpoints are intended for
controlled educational environments.

Production deployments require additional authentication,
authorization, isolation, monitoring and governance.

## 14. Deployment independence

The architecture separates the application, model inference
and data access infrastructure.

| Component | Deployment model |
|---|---|
| Flask | Python process |
| PostgreSQL | Containerized or independently managed |
| Pg Airman MCP | Containerized or independently managed |
| Ollama | Local or remote inference service |
| Apache Superset | Optional independent deployment |
| Superset MCP | Native service within the Superset environment |

The application uses configurable service endpoints.

This allows infrastructure components to be moved
independently without redesigning the analytical workflows.

Remote deployment requires appropriate network access,
authentication and transport security.

See [Deployment Guide](deployment.md) for configuration
and operational instructions.

## 15. Architectural trade-offs

| Decision | Rationale | Trade-off |
|---|---|---|
| Explicit Python orchestration | Educational transparency | More application-level orchestration code |
| MCP-based data access | Standardized tool integration | Additional service dependencies |
| Local model inference | Local control and experimentation | Hardware-dependent latency and model capability |
| Column-level metadata | Simple semantic context | Limited business semantics and lineage |
| Bounded investigations | Controlled execution | Potentially incomplete analytical coverage |
| Evidence references | Traceability to tool results | No guarantee of semantic correctness |
| Structured output | Predictable frontend integration | Requires parsing and validation |
| NDJSON streaming | Visible operational progress | Not a persistent distributed tracing system |

## 16. Scope and future engineering

AI Data Analyst intentionally focuses on demonstrating
LLM integration and analytical orchestration patterns.

Potential extensions include:

- More comprehensive semantic metadata.
- Stronger evidence sufficiency evaluation.
- Independent analytical result verification.
- Persistent audit trails.
- Improved error classification and recovery.
- Automated analytical accuracy benchmarks.
- Query execution and resource budgets.
- Authentication and fine-grained authorization.
- Additional data sources and visualization types.
- Production-grade monitoring and deployment controls.

These are potential extensions, not capabilities claimed
to be implemented in the current version.

---

[Back to project overview](../README.md)
