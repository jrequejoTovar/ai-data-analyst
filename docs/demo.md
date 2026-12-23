# AI Data Analyst — Visual Walkthrough

This walkthrough demonstrates how AI Data Analyst
translates natural-language business questions into
evidence-based analytical workflows using LLMs and MCP.

## 1. Application overview

The application provides a conversational interface
for exploring data through PostgreSQL or Apache Superset.

![Application overview](images/home.png)

## 2. ASK — Direct analytical questions

The ASK strategy is designed for focused business
questions that can be answered through targeted
data discovery and analytical queries.

### Metadata discovery

The agent discovers available tables, columns
and metadata before executing analytical queries.

![Metadata discovery](images/ask-discovery.png)

### Evidence-based results

The application presents findings alongside
references to the underlying analytical evidence.

![ASK results](images/ask-results.png)

### Percentage visualization

Explicit percentage metrics retain their original
numeric scale and display appropriate axis units.

![Percentage chart](images/ask-percentage-chart.png)

### Multidimensional visualization

The visualization engine detects secondary categorical
dimensions and generates grouped bar charts without
aggregating or modifying the original observations.

![Grouped chart](images/ask-grouped-chart.png)

## 3. INVESTIGATE — Exploratory business analysis

The INVESTIGATE strategy addresses broader analytical
questions that require multiple pieces of evidence.

### Progressive evidence collection

The interface exposes analytical progress,
tool execution and intermediate evidence.

![Investigation progress](images/investigation-progress.png)

### Structured analytical synthesis

The final response organizes findings, observations,
hypotheses and recommendations, with evidence references.

![Investigation results](images/investigation-results.png)

### Evidence-based visualizations

Visualizations are generated from retrieved evidence
rather than invented by the language model.

![Investigation visualizations](images/investigation-visualizations.png)

![Job satisfaction analysis](images/investigation-job-satisfaction.png)

## 4. Configurable MCP data sources

The application supports two alternative data-access paths.

### PostgreSQL

Direct database exploration through the PostgreSQL
MCP server, using a restricted database role.

![PostgreSQL configuration](images/admin-postgresql.png)

### Apache Superset

An optional integration with an independently
deployed Apache Superset instance.

![Superset configuration](images/admin-superset.png)

### Superset metadata discovery

The agent can discover available datasets
through the Superset MCP interface.

![Superset discovery](images/superset-discovery.png)

### Superset analytical queries

The application can retrieve analytical evidence
through the configured Superset SQL interface.

![Superset query](images/superset-query.png)

## 5. Analytical transparency and limitations

The application separates data retrieval,
analytical reasoning and visualization.

Evidence references provide traceability to tool results,
but do not guarantee the semantic or numerical correctness
of every generated statement.

Derived metrics should be calculated by the data engine.
Associations identified during an investigation should
not be interpreted as demonstrated causal relationships.

The screenshots represent individual demonstration runs.
Results, execution times and analytical paths may vary
depending on the model, hardware and available data.

## Further reading

- [Architecture](architecture.md)
- [Deployment guide](deployment.md)
- [Testing and validation](testing.md)
- [Project overview](../README.md)
