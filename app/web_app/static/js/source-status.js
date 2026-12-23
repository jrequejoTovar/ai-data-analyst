const SourceStatus = (() => {
    const labels = {
        postgres: "PostgreSQL",
        superset: "Superset"
    };

    let requestId = 0;

    function update(source) {
        const element = document.getElementById("active-source");

        if (!element) return;

        element.textContent =
            labels[source] || "Source unavailable";
    }

    async function refresh() {
        const currentRequest = ++requestId;

        try {
            const response = await fetch("/api/admin/source", {
                cache: "no-store"
            });

            if (!response.ok) {
                throw new Error("Unable to load active source");
            }

            const data = await response.json();

            if (currentRequest === requestId) {
                update(data.source);
            }
        } catch (error) {
            if (currentRequest === requestId) {
                update(null);
            }

            console.warn("Source status unavailable:", error);
        }
    }

    document.addEventListener("DOMContentLoaded", refresh);
    window.addEventListener("focus", refresh);

    return { refresh };
})();
