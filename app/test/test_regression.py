"""Deterministic regression tests.

Run from the repository root:

    PYTHONPATH=app python -m unittest discover \
        -s app/test -p "test_regression.py" -v

No running PostgreSQL, MCP or Ollama services are required.
"""

import unittest

from markupsafe import escape
from mcp.types import CallToolResult, TextContent

from agents import RouterAgent
from app import app
from mcp_client import (
    MCP_SERVERS,
    _validate_read_only_sql,
    _check_result,
)


class RouterParserTests(unittest.TestCase):

    def test_plain_json(self):
        result = RouterAgent._parse_decision(
            '{"strategy":"ask","reason":"Direct query"}'
        )
        self.assertEqual(result["strategy"], "ask")

    def test_markdown_json(self):
        result = RouterAgent._parse_decision(
            '```json\n'
            '{"strategy":"investigate","reason":"Multiple factors"}'
            '\n```'
        )
        self.assertEqual(result["strategy"], "investigate")

    def test_surrounding_text(self):
        result = RouterAgent._parse_decision(
            'Decision: {"strategy":"ask","reason":"Direct query"}'
        )
        self.assertEqual(result["strategy"], "ask")

    def test_missing_reason(self):
        result = RouterAgent._parse_decision(
            '{"strategy":"ask"}'
        )
        self.assertTrue(result["reason"])

    def test_invalid_strategy(self):
        with self.assertRaises(ValueError):
            RouterAgent._parse_decision(
                '{"strategy":"unknown"}'
            )

    def test_invalid_json(self):
        with self.assertRaises(ValueError):
            RouterAgent._parse_decision("Not JSON")


class SQLValidationTests(unittest.TestCase):

    def test_select(self):
        sql = "SELECT COUNT(*) FROM employees"
        self.assertEqual(_validate_read_only_sql(sql), sql)

    def test_aggregation(self):
        sql = (
            "SELECT overtime, COUNT(*) "
            "FROM employees GROUP BY overtime"
        )
        self.assertEqual(_validate_read_only_sql(sql), sql)

    def test_write_operations_rejected(self):
        statements = [
            "UPDATE employees SET age = 30",
            "DELETE FROM employees",
            "INSERT INTO employees VALUES (1)",
            "DROP TABLE employees",
            "CREATE TABLE example (id INT)",
            "ALTER TABLE employees ADD COLUMN x INT",
        ]

        for sql in statements:
            with self.subTest(sql=sql):
                with self.assertRaises(ValueError):
                    _validate_read_only_sql(sql)

    def test_multiple_statements_rejected(self):
        with self.assertRaises(ValueError):
            _validate_read_only_sql(
                "SELECT 1; SELECT 2"
            )

    def test_template_rejected(self):
        with self.assertRaises(ValueError):
            _validate_read_only_sql(
                "SELECT * FROM {{ table_name }}"
            )

    def test_empty_sql_rejected(self):
        with self.assertRaises(ValueError):
            _validate_read_only_sql("")


class MCPResultTests(unittest.TestCase):

    def test_successful_result(self):
        result = CallToolResult(
            content=[
                TextContent(type="text", text="[]")
            ],
            is_error=False,
        )

        self.assertIs(_check_result(result), result)

    def test_protocol_error(self):
        result = CallToolResult(
            content=[
                TextContent(type="text", text="Tool failed")
            ],
            is_error=True,
        )

        with self.assertRaises(RuntimeError):
            _check_result(result)

    def test_text_error(self):
        result = CallToolResult(
            content=[
                TextContent(
                    type="text",
                    text="Error: Invalid SQL",
                )
            ],
            is_error=False,
        )

        with self.assertRaises(RuntimeError):
            _check_result(result)

    def test_json_error(self):
        result = CallToolResult(
            content=[
                TextContent(
                    type="text",
                    text='{"success":false,"error":"Query failed"}',
                )
            ],
            is_error=False,
        )

        with self.assertRaises(RuntimeError):
            _check_result(result)


class FlaskSmokeTests(unittest.TestCase):

    def setUp(self):
        self.client = app.test_client()
        self.original_source = self.client.get(
            "/api/admin/source"
        ).get_json()["source"]

    def tearDown(self):
        self.client.put(
            "/api/admin/source",
            json={"source": self.original_source},
        )

    def test_pages(self):
        for route in ["/", "/analyst", "/admin"]:
            with self.subTest(route=route):
                self.assertEqual(
                    self.client.get(route).status_code,
                    200,
                )

    def test_admin_endpoints(self):
        html = self.client.get(
            "/admin"
        ).get_data(as_text=True)

        for endpoint in MCP_SERVERS.values():
            self.assertIn(str(escape(endpoint)), html)

    def test_admin_presentation(self):
        html = self.client.get(
            "/admin"
        ).get_data(as_text=True)

        self.assertNotIn("Coming next", html)
        self.assertIn(
            "Optional external integration", html
        )

    def test_source_selection(self):
        for source in ["postgres", "superset"]:
            with self.subTest(source=source):
                response = self.client.put(
                    "/api/admin/source",
                    json={"source": source},
                )
                self.assertEqual(response.status_code, 200)

                active = self.client.get(
                    "/api/admin/source"
                ).get_json()["source"]

                self.assertEqual(active, source)

    def test_invalid_source(self):
        response = self.client.put(
            "/api/admin/source",
            json={"source": "invalid"},
        )
        self.assertEqual(response.status_code, 400)

    def test_empty_question(self):
        response = self.client.post(
            "/api/analyze",
            json={"question": ""},
        )
        self.assertEqual(response.status_code, 400)


if __name__ == "__main__":
    unittest.main()
