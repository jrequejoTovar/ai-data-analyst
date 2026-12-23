const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const context = vm.createContext({ console });

const source = fs.readFileSync(
    path.join(__dirname, "../web_app/static/js/charts.js"),
    "utf8"
);

vm.runInContext(source, context);

const infer = context.inferProgressiveChartSpec;
const chooseMetric = context.chooseProgressiveMetric;

test("Select percentage instead of employee count", () => {
    const rows = [
        {
            overtime: "Yes",
            total_employees: 3623,
            attrition_rate: 36.49
        },
        {
            overtime: "No",
            total_employees: 8406,
            attrition_rate: 14.22
        }
    ];

    const spec = infer(rows);

    assert.equal(spec.type, "bar");
    assert.equal(spec.x, "overtime");
    assert.equal(spec.y, "attrition_rate");
    assert.equal(spec.title, "Attrition Rate by Overtime");
});

test("Performance categories must not become a time series", () => {
    const rows = [
        { year_1_performance: "LOW", attrition_rate: 25 },
        { year_1_performance: "GOOD", attrition_rate: 18 },
        { year_1_performance: "EXCELLENT", attrition_rate: 12 }
    ];

    const spec = infer(rows);

    assert.equal(spec.type, "bar");
    assert.equal(spec.x, "year_1_performance");
});

test("ISO dates support line charts", () => {
    const rows = [
        { order_date: "2026-01-01", revenue: 1200 },
        { order_date: "2026-02-01", revenue: 1500 }
    ];

    const spec = infer(rows);

    assert.equal(spec.type, "line");
    assert.equal(spec.x, "order_date");
    assert.equal(spec.y, "revenue");
});

test("Explicit years support line charts", () => {
    const rows = [
        { year: 2024, revenue: 1200 },
        { year: 2025, revenue: 1500 },
        { year: 2026, revenue: 1800 }
    ];

    const spec = infer(rows);

    assert.equal(spec.type, "line");
    assert.equal(spec.x, "year");
    assert.equal(spec.y, "revenue");
});

test("Metric selection works outside HR datasets", () => {
    const metric = chooseMetric([
        "total_orders",
        "returned_orders",
        "return_rate_percent"
    ]);

    assert.equal(metric, "return_rate_percent");
});

test("Average values take precedence over raw counts", () => {
    const metric = chooseMetric([
        "total_transactions",
        "average_transaction_value"
    ]);

    assert.equal(metric, "average_transaction_value");
});

test("Chart title reflects selected retail metric", () => {
    const rows = [
        { country: "Spain", total_orders: 100, revenue: 2500 },
        { country: "France", total_orders: 150, revenue: 3800 }
    ];

    const spec = infer(rows);

    assert.equal(spec.type, "bar");
    assert.equal(spec.x, "country");
    assert.equal(spec.y, "revenue");
    assert.equal(spec.title, "Revenue by Country");
});

test("Numeric observations support scatter charts", () => {
    const rows = [
        { advertising_spend: 100, revenue: 1000 },
        { advertising_spend: 200, revenue: 1600 },
        { advertising_spend: 300, revenue: 2400 }
    ];

    const spec = infer(rows);

    assert.equal(spec.type, "scatter");
    assert.equal(spec.x, "advertising_spend");
    assert.equal(spec.y, "revenue");
});

test("Single KPI does not require a chart", () => {
    const spec = infer([{ total_employees: 12029 }]);

    assert.equal(spec, null);
});

test("Empty results do not generate a chart", () => {
    assert.equal(infer([]), null);
});

test("Temporal dimension cannot also be the metric", () => {
    const rows = [
        { revenue: 1200, year: 2024 },
        { revenue: 1500, year: 2025 },
        { revenue: 1800, year: 2026 }
    ];

    const spec = infer(rows);

    assert.equal(spec.type, "line");
    assert.equal(spec.x, "year");
    assert.equal(spec.y, "revenue");
    assert.notEqual(spec.x, spec.y);
});

test("Single categorical observation does not generate a chart", () => {
    const rows = [
        { country: "Spain", revenue: 2500 }
    ];

    assert.equal(infer(rows), null);
});

test("Explicit percentage fields are recognized", () => {
    const isPercentage = context.isPercentageMetric;

    assert.equal(isPercentage("attrition_rate_percent"), true);
    assert.equal(isPercentage("return_rate_pct"), true);
    assert.equal(isPercentage("conversion_percentage"), true);
});

test("Ambiguous rates and ratios are not assumed to be percentages", () => {
    const isPercentage = context.isPercentageMetric;

    assert.equal(isPercentage("attrition_rate"), false);
    assert.equal(isPercentage("debt_ratio"), false);
    assert.equal(isPercentage("revenue"), false);
});

test("Percentage formatting preserves original numeric magnitude", () => {
    const format = context.formatMetricValue;

    assert.equal(format(36.49, "attrition_rate_percent"), "36.49%");
    assert.equal(format(0.35, "debt_ratio"), "0.35");
    assert.equal(format(2500, "revenue"), "2500");
});

test("Vertical percentage chart formats the Y axis", () => {
    const rows = [
        { category: "A", rate_percent: 36.49 },
        { category: "B", rate_percent: 14.22 }
    ];

    const config = context.buildChartConfig(infer(rows), rows);

    assert.equal(config.options.indexAxis, "x");
    assert.equal(config.options.scales.y.ticks.callback(20), "20%");
    assert.equal(config.options.scales.y.title.text, "%");
});

test("Horizontal percentage chart formats the X axis", () => {
    const rows = Array.from(
        { length: 6 },
        (_, i) => ({
            category: `Group ${i}`,
            rate_percent: i * 10
        })
    );

    const config = context.buildChartConfig(infer(rows), rows);

    assert.equal(config.options.indexAxis, "y");
    assert.equal(config.options.scales.x.ticks.callback(20), "20%");
    assert.equal(config.options.scales.x.title.text, "%");
});

test("Non-percentage charts preserve ordinary numeric axes", () => {
    const rows = [
        { country: "Spain", revenue: 2500 },
        { country: "France", revenue: 3800 }
    ];

    const config = context.buildChartConfig(infer(rows), rows);

    assert.equal(
        config.options.scales.y.ticks.callback,
        undefined
    );
});

test("Repeated categories preserve the second dimension", () => {
    const rows = [
        { balance: "Bad", attrition: "No", count: 419 },
        { balance: "Bad", attrition: "Yes", count: 193 },
        { balance: "Best", attrition: "No", count: 980 },
        { balance: "Best", attrition: "Yes", count: 224 }
    ];

    const spec = infer(rows);

    assert.equal(spec.type, "bar");
    assert.equal(spec.x, "balance");
    assert.equal(spec.y, "count");
    assert.equal(spec.group, "attrition");
    assert.equal(spec.title, "Count by Balance and Attrition");
});

test("Grouped charts preserve original observations", () => {
    const rows = [
        { balance: "Bad", attrition: "No", count: 419 },
        { balance: "Bad", attrition: "Yes", count: 193 },
        { balance: "Best", attrition: "No", count: 980 },
        { balance: "Best", attrition: "Yes", count: 224 }
    ];

    const config = context.buildChartConfig(infer(rows), rows);

    assert.equal(config.data.labels.length, 2);
    assert.equal(config.data.datasets.length, 2);

    const stayed = config.data.datasets.find(d => d.label === "No");
    const left = config.data.datasets.find(d => d.label === "Yes");

    assert.equal(stayed.data[0], 419);
    assert.equal(stayed.data[1], 980);
    assert.equal(left.data[0], 193);
    assert.equal(left.data[1], 224);

    assert.equal(config.options.plugins.legend.display, true);
});

test("Final chart specifications detect missing grouping", () => {
    const rows = [
        { country: "Spain", channel: "Online", revenue: 100 },
        { country: "Spain", channel: "Retail", revenue: 200 },
        { country: "France", channel: "Online", revenue: 300 },
        { country: "France", channel: "Retail", revenue: 400 }
    ];

    const spec = context.normalizeChartSpec({
        type: "bar",
        title: "Revenue by Country",
        x: "country",
        y: "revenue"
    }, rows);

    assert.equal(spec.group, "channel");
    assert.equal(spec.title, "Revenue by Country and Channel");
});

test("Missing combinations remain null rather than zero", () => {
    const rows = [
        { country: "Spain", channel: "Online", revenue: 100 },
        { country: "Spain", channel: "Retail", revenue: 200 },
        { country: "France", channel: "Online", revenue: 300 }
    ];

    const config = context.buildChartConfig(infer(rows), rows);

    const retail = config.data.datasets.find(d => d.label === "Retail");

    assert.equal(retail.data[0], 200);
    assert.equal(retail.data[1], null);
});

test("Ambiguous repeated categories do not generate charts", () => {
    const rows = [
        { country: "Spain", revenue: 100 },
        { country: "Spain", revenue: 200 },
        { country: "France", revenue: 300 }
    ];

    assert.equal(infer(rows), null);
});

test("Duplicate dimension combinations are not aggregated", () => {
    const rows = [
        { country: "Spain", channel: "Online", revenue: 100 },
        { country: "Spain", channel: "Online", revenue: 200 },
        { country: "Spain", channel: "Retail", revenue: 300 }
    ];

    assert.equal(infer(rows), null);
});

test("Grouped percentage charts preserve percentage units", () => {
    const rows = [
        { region: "North", channel: "Online", rate_percent: 25 },
        { region: "North", channel: "Retail", rate_percent: 30 },
        { region: "South", channel: "Online", rate_percent: 15 },
        { region: "South", channel: "Retail", rate_percent: 20 }
    ];

    const config = context.buildChartConfig(infer(rows), rows);

    assert.equal(config.options.scales.y.ticks.callback(25), "25%");
    assert.equal(config.data.datasets.length, 2);
});

test("Multiple possible grouping dimensions remain ambiguous", () => {
    const rows = [
        {
            country: "Spain",
            channel: "Online",
            segment: "Consumer",
            revenue: 100
        },
        {
            country: "Spain",
            channel: "Retail",
            segment: "Business",
            revenue: 200
        },
        {
            country: "France",
            channel: "Online",
            segment: "Consumer",
            revenue: 300
        },
        {
            country: "France",
            channel: "Retail",
            segment: "Business",
            revenue: 400
        }
    ];

    assert.equal(infer(rows), null);
});
