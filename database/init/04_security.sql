-- Creates the restricted database role used by the MCP server.

\getenv mcp_user MCP_DB_USER
\getenv mcp_password MCP_DB_PASSWORD
\getenv db_name POSTGRES_DB

\getenv admin_user POSTGRES_USER

-- Prevent accidental modification of the administrator role.
SELECT (
    :'mcp_user' <> :'admin_user'
    AND length(:'mcp_user') > 0
    AND length(:'mcp_password') > 0
) AS valid_mcp_config
\gset

\if :valid_mcp_config
\else
    \echo 'ERROR: Invalid MCP database role configuration.'
    DO $$ BEGIN
        RAISE EXCEPTION 'Invalid MCP database role configuration';
    END $$;
\endif


SELECT format(
    'CREATE ROLE %I LOGIN PASSWORD %L',
    :'mcp_user',
    :'mcp_password'
)
WHERE NOT EXISTS (
    SELECT 1 FROM pg_roles WHERE rolname = :'mcp_user'
)
\gexec

ALTER ROLE :"mcp_user"
    NOSUPERUSER
    NOCREATEDB
    NOCREATEROLE
    NOREPLICATION
    NOBYPASSRLS;

REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE TEMPORARY ON DATABASE :"db_name" FROM PUBLIC;

GRANT CONNECT ON DATABASE :"db_name" TO :"mcp_user";
GRANT USAGE ON SCHEMA public TO :"mcp_user";
GRANT SELECT ON ALL TABLES IN SCHEMA public TO :"mcp_user";

ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT SELECT ON TABLES TO :"mcp_user";

ALTER ROLE :"mcp_user"
    SET default_transaction_read_only = on;
