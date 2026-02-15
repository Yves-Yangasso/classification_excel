/**
 * StatsView.js
 * Manages the Statistics View.
 */
(function () {
    class StatsView {
        constructor() { }

        init() {
            // No specific events for now
        }

        render() {
            const container = document.getElementById('stats-container');
            container.innerHTML = '';

            const allData = window.App.store.getAll();
            if (allData.length === 0) {
                container.innerHTML = '<div class="col-12 text-center text-muted mt-5">Aucune donnée disponible. Importez un dossier.</div>';
                return;
            }

            // 1. Calculate General Stats
            const totalFiles = window.App.store.getFiles().length;
            const filesMap = new Map(); // filename -> row count
            const sheetsMap = new Map(); // sheetname (unique per file) -> row count

            allData.forEach(row => {
                filesMap.set(row.file.name, (filesMap.get(row.file.name) || 0) + 1);

                const sheetKey = `${row.file.name}::${row.sheet.name}`;
                sheetsMap.set(sheetKey, (sheetsMap.get(sheetKey) || 0) + 1);
            });

            const totalSheets = sheetsMap.size;
            const totalRows = allData.length;

            // 2. Generate Cards
            this.createCard(container, 'Total Fichiers', totalFiles, 'primary');
            this.createCard(container, 'Total Feuilles', totalSheets, 'success');
            this.createCard(container, 'Total Lignes', totalRows, 'info');

            // 3. Detailed File Stats Table
            this.createListCard(container, 'Répartition par Fichier', filesMap, (key, count) => key);

            // 4. Detailed Sheet Stats Table using a slightly different format (parsed key)
            // ...Simplified for this refactor to use same helper or manual...
            // Manual for Sheets to split name
            const sheetTableCol = document.createElement('div');
            sheetTableCol.className = 'col-md-6 mt-4';
            sheetTableCol.innerHTML = `
                <div class="card h-100 shadow-sm">
                    <div class="card-header">Répartition par Feuille</div>
                    <div class="card-body overflow-auto" style="max-height: 300px;">
                        <ul class="list-group list-group-flush">
                            ${Array.from(sheetsMap.entries()).map(([key, count]) => {
                const [f, s] = key.split('::');
                return `
                                <li class="list-group-item d-flex justify-content-between align-items-center">
                                    <div>
                                        <strong>${s}</strong> <br>
                                        <small class="text-muted">${f}</small>
                                    </div>
                                    <span class="badge bg-success rounded-pill">${count}</span>
                                </li>
                            `}).join('')}
                        </ul>
                    </div>
                </div>
            `;
            container.appendChild(sheetTableCol);

            // 5. Column Analysis
            this.renderNumericStats(container, allData);
        }

        createListCard(container, title, map, labelFn) {
            const col = document.createElement('div');
            col.className = 'col-md-6 mt-4';
            col.innerHTML = `
                <div class="card h-100 shadow-sm">
                    <div class="card-header">${title}</div>
                    <div class="card-body overflow-auto" style="max-height: 300px;">
                        <ul class="list-group list-group-flush">
                            ${Array.from(map.entries()).map(([key, count]) => `
                                <li class="list-group-item d-flex justify-content-between align-items-center">
                                    ${labelFn(key, count)}
                                    <span class="badge bg-primary rounded-pill">${count}</span>
                                </li>
                            `).join('')}
                        </ul>
                    </div>
                </div>
            `;
            container.appendChild(col);
        }

        renderNumericStats(container, allData) {
            const numericStats = {};

            allData.forEach(row => {
                Object.entries(row.data).forEach(([key, val]) => {
                    const num = parseFloat(val);
                    if (!isNaN(num) && typeof num === 'number') {
                        if (!numericStats[key]) {
                            numericStats[key] = { sum: 0, count: 0, min: num, max: num };
                        }
                        numericStats[key].sum += num;
                        numericStats[key].count++;
                        if (num < numericStats[key].min) numericStats[key].min = num;
                        if (num > numericStats[key].max) numericStats[key].max = num;
                    }
                });
            });

            const numericCols = Object.keys(numericStats);
            if (numericCols.length > 0) {
                const statsTableCol = document.createElement('div');
                statsTableCol.className = 'col-12 mt-4';
                statsTableCol.innerHTML = `
                    <div class="card shadow-sm">
                        <div class="card-header">Statistiques Colonnes Numériques</div>
                        <div class="card-body table-responsive">
                            <table class="table table-sm text-center">
                                <thead>
                                    <tr>
                                        <th>Colonne</th>
                                        <th>Moyenne</th>
                                        <th>Min</th>
                                        <th>Max</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${numericCols.map(col => {
                    const s = numericStats[col];
                    const avg = (s.sum / s.count).toFixed(2);
                    return `
                                        <tr>
                                            <td class="text-start">${col}</td>
                                            <td>${avg}</td>
                                            <td>${s.min}</td>
                                            <td>${s.max}</td>
                                        </tr>
                                        `;
                }).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>
                `;
                container.appendChild(statsTableCol);
            }
        }

        createCard(container, title, value, color) {
            const col = document.createElement('div');
            col.className = 'col-md-4 mt-2';
            col.innerHTML = `
                <div class="card border-start border-4 border-${color} shadow-sm">
                    <div class="card-body">
                        <h6 class="card-title text-muted text-uppercase small">${title}</h6>
                        <h3 class="card-text text-${color}">${value}</h3>
                    </div>
                </div>
            `;
            container.appendChild(col);
        }
    }

    window.App = window.App || {};
    window.App.statsView = new StatsView();
})();
