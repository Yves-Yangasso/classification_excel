/**
 * ChartView.js
 * Manages the Chart.js integration.
 */
(function () {
    class ChartView {
        constructor() {
            this.chart = null;
        }

        init() {
            document.getElementById('btn-update-chart').addEventListener('click', () => this.renderChart());
        }

        render() {
            this.updateDropdowns();
        }

        updateDropdowns() {
            const xSelect = document.getElementById('chart-axis-x');
            const ySelect = document.getElementById('chart-axis-y');

            const keys = window.App.store.getAllKeys();

            const populate = (select) => {
                const current = select.value;
                select.innerHTML = '<option value="">Choisir une colonne...</option>';
                keys.forEach(k => {
                    const opt = document.createElement('option');
                    opt.value = k;
                    opt.textContent = k;
                    if (k === current) opt.selected = true;
                    select.appendChild(opt);
                });
            };

            populate(xSelect);
            populate(ySelect);
        }

        renderChart() {
            const data = window.App.filters.apply(window.App.store.getAll());
            if (data.length === 0) return;

            const xKey = document.getElementById('chart-axis-x').value;
            const yKey = document.getElementById('chart-axis-y').value;
            const type = document.getElementById('chart-type').value;

            if (!xKey) {
                alert("Veuillez choisir une colonne pour l'Axe X (Catégorie)");
                return;
            }

            const aggregated = {};

            data.forEach(item => {
                const label = item.data[xKey] || "N/A";

                if (yKey) {
                    const val = parseFloat(item.data[yKey]);
                    if (!isNaN(val)) {
                        aggregated[label] = (aggregated[label] || 0) + val;
                    }
                } else {
                    aggregated[label] = (aggregated[label] || 0) + 1;
                }
            });

            const labels = Object.keys(aggregated);
            const values = Object.values(aggregated);

            if (labels.length > 50) {
                alert("Attention : Trop de données pour un graphique lisible (" + labels.length + " catégories). Affichage des 50 premières.");
            }

            const ctx = document.getElementById('mainChart').getContext('2d');

            if (this.chart) {
                this.chart.destroy();
            }

            const colors = labels.map(() => `hsl(${Math.random() * 360}, 70%, 60%)`);

            this.chart = new Chart(ctx, {
                type: type,
                data: {
                    labels: labels,
                    datasets: [{
                        label: yKey ? `${yKey} (Somme)` : `Nombre d'éléments par ${xKey}`,
                        data: values,
                        backgroundColor: colors,
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                        }
                    }
                }
            });
        }
    }

    window.App = window.App || {};
    window.App.chartView = new ChartView();
})();
