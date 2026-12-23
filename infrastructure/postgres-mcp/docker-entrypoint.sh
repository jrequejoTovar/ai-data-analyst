#!/bin/bash

set -euo pipefail

# Backward compatibility with the legacy DATABASE_URI variable.
if [[ -z "${AIRMAN_MCP_DATABASE_URL:-}" && -n "${DATABASE_URI:-}" ]]; then
    export AIRMAN_MCP_DATABASE_URL="$DATABASE_URI"
fi

# Default configuration for containerized MCP deployments.
export AIRMAN_MCP_TRANSPORT="${AIRMAN_MCP_TRANSPORT:-streamable-http}"
export AIRMAN_MCP_STREAMABLE_HTTP_HOST="${AIRMAN_MCP_STREAMABLE_HTTP_HOST:-0.0.0.0}"
export AIRMAN_MCP_STREAMABLE_HTTP_PORT="${AIRMAN_MCP_STREAMABLE_HTTP_PORT:-8001}"

# Execute the MCP server without logging sensitive arguments.
exec "$@"
