/**
 * TableView.js
 * Manages the Table View with dynamic headers, pagination, sorting, column selection, and row details popup.
 * Version améliorée avec système de tri visuel
 */

(function () {
    class TableView {
        constructor() {
            this.currentPage = 1;
            this.pageSize = 50;
            this.currentData = [];
            this.sortColumn = null;
            this.sortDirection = 'asc';
            this.columnFilters = {};
            
            // Column visibility management
            this.visibleColumns = new Set(['Fichier', 'Feuille']); // Always show these
            this.availableColumns = [];
        }

        init() {
            // Event listeners
            document.getElementById('table-prev').addEventListener('click', () => this.changePage(-1));
            document.getElementById('table-next').addEventListener('click', () => this.changePage(1));

            document.getElementById('table-filter-file').addEventListener('change', (e) => {
                window.App.filters.setCriteria({ fileName: e.target.value, sheetName: "" });
                this.resetAndRender();
                document.dispatchEvent(new CustomEvent('filter-changed'));
            });

            document.getElementById('table-filter-sheet').addEventListener('change', (e) => {
                window.App.filters.setCriteria({ sheetName: e.target.value });
                this.resetAndRender();
            });

            // Column selector button
            document.getElementById('btn-column-selector').addEventListener('click', () => {
                this.showColumnSelector();
            });
        }

        resetAndRender() {
            this.currentPage = 1;
            this.render();
        }

        getAllAvailableColumns() {
            const keys = new Set();
            this.currentData.forEach(row => {
                Object.keys(row.data).forEach(k => keys.add(k));
            });
            return Array.from(keys).sort();
        }

        showColumnSelector() {
            const dynamicCols = this.getAllAvailableColumns();
            
            const modalHtml = `
                <div class="modal fade" id="columnSelectorModal" tabindex="-1">
                    <div class="modal-dialog modal-dialog-scrollable">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title">Sélectionner les colonnes à afficher</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                            </div>
                            <div class="modal-body">
                                <div class="alert alert-info small">
                                    <i class="bi bi-info-circle"></i> Les colonnes "Fichier" et "Feuille" sont toujours affichées.
                                </div>
                                <div class="list-group">
                                    ${dynamicCols.map(col => `
                                        <label class="list-group-item">
                                            <input class="form-check-input me-2 column-checkbox" type="checkbox" 
                                                value="${col}" ${this.visibleColumns.has(col) ? 'checked' : ''}>
                                            ${col}
                                        </label>
                                    `).join('')}
                                </div>
                            </div>
                            <div class="modal-footer">
                                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Annuler</button>
                                <button type="button" class="btn btn-primary" id="apply-columns">Appliquer</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            // Remove existing modal if any
            const existing = document.getElementById('columnSelectorModal');
            if (existing) existing.remove();

            document.body.insertAdjacentHTML('beforeend', modalHtml);
            const modal = new bootstrap.Modal(document.getElementById('columnSelectorModal'));
            
            document.getElementById('apply-columns').addEventListener('click', () => {
                // Reset visible columns but keep fixed ones
                this.visibleColumns = new Set(['Fichier', 'Feuille']);
                
                document.querySelectorAll('.column-checkbox:checked').forEach(cb => {
                    this.visibleColumns.add(cb.value);
                });
                
                modal.hide();
                this.render();
            });

            modal.show();
        }

        showRowDetails(rowData) {
            const modalHtml = `
                <div class="modal fade" id="rowDetailsModal" tabindex="-1">
                    <div class="modal-dialog modal-lg modal-dialog-scrollable">
                        <div class="modal-content">
                            <div class="modal-header bg-primary text-white">
                                <h5 class="modal-title">
                                    <i class="bi bi-info-circle me-2"></i>Détails de la ligne
                                </h5>
                                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                            </div>
                            <div class="modal-body">
                                <div class="card mb-3 border-0 bg-light">
                                    <div class="card-body">
                                        <h6 class="card-subtitle mb-2 text-muted">
                                            <i class="bi bi-file-earmark"></i> Fichier: <strong>${rowData.file.name}</strong>
                                        </h6>
                                        <h6 class="card-subtitle text-muted">
                                            <i class="bi bi-grid-3x3"></i> Feuille: <strong>${rowData.sheet.name}</strong>
                                        </h6>
                                    </div>
                                </div>
                                
                                <h6 class="mb-3">Données:</h6>
                                <div class="table-responsive">
                                    <table class="table table-hover table-bordered">
                                        <thead class="table-light">
                                            <tr>
                                                <th style="width: 40%;">Colonne</th>
                                                <th style="width: 60%;">Valeur</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            ${Object.entries(rowData.data).map(([key, value]) => `
                                                <tr>
                                                    <td class="fw-bold">${key}</td>
                                                    <td>${value !== undefined && value !== null ? value : '<em class="text-muted">vide</em>'}</td>
                                                </tr>
                                            `).join('')}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            <div class="modal-footer">
                                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Fermer</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            const existing = document.getElementById('rowDetailsModal');
            if (existing) existing.remove();

            document.body.insertAdjacentHTML('beforeend', modalHtml);
            const modal = new bootstrap.Modal(document.getElementById('rowDetailsModal'));
            modal.show();
        }

        render() {
            const store = window.App.store;
            const filters = window.App.filters;

            let processedData = filters.apply(store.getAll());

            if (Object.keys(this.columnFilters).length > 0) {
                processedData = processedData.filter(row => {
                    return Object.entries(this.columnFilters).every(([key, filterText]) => {
                        if (!filterText) return true;
                        let cellValue = "";
                        if (key === 'Fichier') cellValue = row.file.name;
                        else if (key === 'Feuille') cellValue = row.sheet.name;
                        else cellValue = row.data[key];
                        return String(cellValue || "").toLowerCase().includes(filterText.toLowerCase());
                    });
                });
            }

            if (this.sortColumn) {
                processedData.sort((a, b) => {
                    let valA, valB;
                    if (this.sortColumn === 'Fichier') {
                        valA = a.file.name; valB = b.file.name;
                    } else if (this.sortColumn === 'Feuille') {
                        valA = a.sheet.name; valB = b.sheet.name;
                    } else {
                        valA = a.data[this.sortColumn]; valB = b.data[this.sortColumn];
                    }

                    if (valA === undefined || valA === null) return 1;
                    if (valB === undefined || valB === null) return -1;

                    const numA = parseFloat(valA);
                    const numB = parseFloat(valB);
                    if (!isNaN(numA) && !isNaN(numB)) {
                        return this.sortDirection === 'asc' ? numA - numB : numB - numA;
                    }

                    valA = String(valA).toLowerCase();
                    valB = String(valB).toLowerCase();
                    if (valA < valB) return this.sortDirection === 'asc' ? -1 : 1;
                    if (valA > valB) return this.sortDirection === 'asc' ? 1 : -1;
                    return 0;
                });
            }

            this.currentData = processedData;

            const totalPages = Math.ceil(processedData.length / this.pageSize);
            if (this.currentPage > totalPages) this.currentPage = totalPages || 1;
            if (processedData.length === 0) this.currentPage = 1;

            const start = (this.currentPage - 1) * this.pageSize;
            const end = start + this.pageSize;
            const pageData = processedData.slice(start, end);

            document.getElementById('table-info').textContent = `Page ${this.currentPage} / ${totalPages > 0 ? totalPages : 1} (${processedData.length} lignes)`;
            document.getElementById('table-prev').disabled = this.currentPage <= 1;
            document.getElementById('table-next').disabled = this.currentPage >= totalPages;

            this.updateDropdowns();

            const thead = document.querySelector('#main-table thead');
            const tbody = document.querySelector('#main-table tbody');

            thead.innerHTML = '';
            tbody.innerHTML = '';

            if (pageData.length === 0) {
                if (store.getAll().length === 0) {
                    tbody.innerHTML = '<tr><td class="text-center p-3">Aucune donnée trouvée. Importez un fichier.</td></tr>';
                    return;
                }
            }

            // Get all available columns and initialize visibility if first time
            const allDynamicCols = this.getAllAvailableColumns();
            
            // If no columns selected yet, select first 5
            if (this.visibleColumns.size === 2) { // Only Fichier and Feuille
                allDynamicCols.slice(0, 5).forEach(col => this.visibleColumns.add(col));
            }

            const dynamicHeaders = allDynamicCols.filter(h => this.visibleColumns.has(h));
            const fixedHeaders = ['Fichier', 'Feuille'];
            const allHeaders = [...fixedHeaders, ...dynamicHeaders];

            // Render Header avec système de tri amélioré
            const trHead = document.createElement('tr');
            allHeaders.forEach(h => {
                const th = document.createElement('th');
                th.style.userSelect = 'none'; // Empêcher la sélection du texte lors du clic
                
                const div = document.createElement('div');
                div.className = 'd-flex flex-column';

                const topRow = document.createElement('div');
                topRow.className = 'd-flex justify-content-between align-items-center';
                topRow.style.cursor = 'pointer';
                topRow.style.padding = '4px 0';
                topRow.style.transition = 'background-color 0.2s';

                // Icônes de tri améliorées
                let sortIcon = '<i class="bi bi-arrow-down-up text-muted" style="opacity: 0.3; font-size: 0.9rem;"></i>';
                let sortClass = '';
                let titleTooltip = 'Cliquer pour trier';
                
                if (this.sortColumn === h) {
                    sortClass = 'fw-bold text-primary';
                    if (this.sortDirection === 'asc') {
                        sortIcon = '<i class="bi bi-sort-up text-primary" style="font-size: 1.1rem;"></i>';
                        titleTooltip = 'Tri croissant - Cliquer pour trier décroissant';
                    } else {
                        sortIcon = '<i class="bi bi-sort-down text-primary" style="font-size: 1.1rem;"></i>';
                        titleTooltip = 'Tri décroissant - Cliquer pour retirer le tri';
                    }
                }

                topRow.innerHTML = `
                    <span class="${sortClass}" style="flex-grow: 1;">${h}</span> 
                    <span style="margin-left: 8px;">${sortIcon}</span>
                `;
                
                topRow.title = titleTooltip;
                topRow.onclick = () => this.handleSort(h);
                
                // Effet hover
                topRow.onmouseenter = () => {
                    topRow.style.backgroundColor = 'rgba(13, 110, 253, 0.1)';
                };
                topRow.onmouseleave = () => {
                    topRow.style.backgroundColor = 'transparent';
                };

                const input = document.createElement('input');
                input.type = 'text';
                input.className = 'table-filter-input mt-1';
                input.placeholder = 'Filtrer...';
                input.value = this.columnFilters[h] || "";
                input.onclick = (e) => e.stopPropagation();
                input.oninput = (e) => this.handleFilter(h, e.target.value);

                div.appendChild(topRow);
                div.appendChild(input);
                th.appendChild(div);
                trHead.appendChild(th);
            });
            thead.appendChild(trHead);

            if (pageData.length === 0) {
                tbody.innerHTML = '<tr><td colspan="100%" class="text-center p-3">Aucun résultat pour ces filtres</td></tr>';
                return;
            }

            // Render Body with click handler
            pageData.forEach(row => {
                const tr = document.createElement('tr');
                tr.style.cursor = 'pointer';
                tr.addEventListener('click', () => this.showRowDetails(row));

                const tdFile = document.createElement('td');
                tdFile.textContent = row.file.name;
                tr.appendChild(tdFile);

                const tdSheet = document.createElement('td');
                tdSheet.textContent = row.sheet.name;
                tr.appendChild(tdSheet);

                dynamicHeaders.forEach(key => {
                    const td = document.createElement('td');
                    const val = row.data[key];
                    td.textContent = (val !== undefined && val !== null) ? val : "";
                    tr.appendChild(td);
                });

                tbody.appendChild(tr);
            });
        }

        handleSort(column) {
            if (this.sortColumn === column) {
                // Si on clique sur la même colonne
                if (this.sortDirection === 'asc') {
                    // Passer de croissant à décroissant
                    this.sortDirection = 'desc';
                } else {
                    // Retirer le tri (revenir à l'ordre original)
                    this.sortColumn = null;
                    this.sortDirection = 'asc';
                }
            } else {
                // Nouvelle colonne : commencer par tri croissant
                this.sortColumn = column;
                this.sortDirection = 'asc';
            }
            this.render();
        }

        handleFilter(column, value) {
            this.columnFilters[column] = value;
            if (this.debounceTimer) clearTimeout(this.debounceTimer);
            this.debounceTimer = setTimeout(() => {
                this.currentPage = 1;
                this.render();
            }, 300);
        }

        updateDropdowns() {
            const fileSelect = document.getElementById('table-filter-file');
            const sheetSelect = document.getElementById('table-filter-sheet');

            const currentFile = window.App.filters.criteria.fileName;
            const currentSheet = window.App.filters.criteria.sheetName;

            const files = window.App.store.getFiles();
            fileSelect.innerHTML = '<option value="">Tous les fichiers</option>';
            files.forEach(f => {
                const opt = document.createElement('option');
                opt.value = f;
                opt.textContent = f;
                opt.selected = f === currentFile;
                fileSelect.appendChild(opt);
            });

            if (currentFile) {
                const sheets = window.App.store.getSheets(currentFile);
                sheetSelect.innerHTML = '<option value="">Toutes les feuilles</option>';
                sheetSelect.disabled = false;
                sheets.forEach(s => {
                    const opt = document.createElement('option');
                    opt.value = s;
                    opt.textContent = s;
                    opt.selected = s === currentSheet;
                    sheetSelect.appendChild(opt);
                });
            } else {
                sheetSelect.innerHTML = '<option value="">Toutes les feuilles</option>';
                sheetSelect.disabled = true;
            }
        }

        changePage(delta) {
            this.currentPage += delta;
            this.render();
            document.querySelector('.card-body').scrollTop = 0;
        }
    }

    window.App = window.App || {};
    window.App.tableView = new TableView();
})();