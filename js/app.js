/**
 * App.js
 * Main entry point. Orchestrates the modules.
 */

(function () {
    class Application {
        constructor() {
            this.currentView = 'dashboard';
        }

        init() {
            console.log('App Initializing...');

            // Accessing modules from Global
            const { tableView, chartView, mapView, statsView, store, excelLoader, filters } = window.App;

            // Initialize Views
            tableView.init();
            chartView.init();
            mapView.init();
            statsView.init();

            // Bind global events
            this.bindEvents();

            // Subscribe to store updates
            store.subscribe(() => {
                this.updateDashboardCounts();
                this.refreshCurrentView();
                this.updateFileList();
            });
        }

        bindEvents() {
            // Navigation (Sidebar)
            document.querySelectorAll('#sidebar-wrapper a.list-group-item').forEach(link => {
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    const viewId = link.getAttribute('data-view');
                    this.switchView(viewId);

                    document.querySelectorAll('#sidebar-wrapper a.list-group-item').forEach(l => l.classList.remove('active'));
                    link.classList.add('active');
                });
            });

            // Sidebar Toggle
            document.getElementById('menu-toggle').addEventListener('click', (e) => {
                e.preventDefault();
                document.getElementById('wrapper').classList.toggle('toggled');
            });

            // Import Excel
            const fileInput = document.getElementById('excel-upload');
            fileInput.addEventListener('change', async (e) => {
                if (e.target.files.length > 0) {

                    try {
                        // Pass a callback to control loading spinner
                        await window.App.loader.processFiles(e.target.files, (isLoading) => {
                            this.showLoading(isLoading);
                        });
                        this.showAlert(`Import terminé avec succès`, 'success');
                    } catch (err) {
                        this.showLoading(false);
                        this.showAlert(`Erreur : ${err.message}`, 'danger');
                    } finally {
                        fileInput.value = '';
                    }
                }
            });

            // Global Search
            const searchInput = document.getElementById('global-search');
            searchInput.addEventListener('input', (e) => {
                window.App.filters.setCriteria({ globalSearch: e.target.value });
                this.refreshCurrentView();
            });

            // Export JSON
            document.getElementById('btn-export-json').addEventListener('click', () => {
                const data = window.App.store.getAll();
                const json = JSON.stringify(data, null, 2);
                const blob = new Blob([json], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `memory_${new Date().toISOString().slice(0, 10)}.json`;
                a.click();
                URL.revokeObjectURL(url);
            });

            // Import JSON
            const jsonInput = document.getElementById('import-json-input');
            document.getElementById('btn-import-json').addEventListener('click', () => jsonInput.click());
            jsonInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (!file) return;

                this.showLoading(true);
                const reader = new FileReader();
                reader.onload = (evt) => {
                    try {
                        const data = JSON.parse(evt.target.result);
                        window.App.store.importData(data);
                        this.showAlert('Mémoire chargée avec succès', 'success');
                    } catch (err) {
                        this.showAlert('Erreur lors de la lecture du JSON', 'danger');
                    } finally {
                        this.showLoading(false);
                    }
                };
                reader.readAsText(file);
            });
        }

        switchView(viewName) {
            document.querySelectorAll('.view-section').forEach(el => el.classList.add('d-none'));

            const target = document.getElementById(`view-${viewName}`);
            if (target) {
                target.classList.remove('d-none');
                this.currentView = viewName;
                this.refreshCurrentView();
            }
        }

        refreshCurrentView() {
            const { tableView, chartView, mapView, statsView } = window.App;

            switch (this.currentView) {
                case 'table':
                    tableView.render();
                    break;
                case 'charts':
                    chartView.render();
                    break;
                case 'map':
                    mapView.render();
                    break;
                case 'stats':
                    statsView.render();
                    break;
                case 'dashboard':
                    break;
            }
        }

        updateDashboardCounts() {
            const store = window.App.store;
            document.getElementById('dash-total-files').textContent = store.getFiles().length;

            let sheetCount = 0;
            store.getFiles().forEach(f => sheetCount += store.getSheets(f).length);
            document.getElementById('dash-total-sheets').textContent = sheetCount;

            document.getElementById('dash-total-rows').textContent = store.getAll().length;
        }

        updateFileList() {
            const list = document.getElementById('file-list-container');
            const files = window.App.store.getFiles();
            if (files.length === 0) {
                list.innerHTML = '<p class="fst-italic text-center mt-2">Aucun fichier</p>';
                return;
            }

            list.innerHTML = '';
            files.forEach(f => {
                const div = document.createElement('div');
                div.className = 'text-truncate py-1 border-bottom border-secondary';
                div.title = f;
                div.innerHTML = `<i class="bi bi-file-earmark-excel me-2"></i>${f}`;
                list.appendChild(div);
            });
        }

        showAlert(message, type = 'info') {
            const area = document.getElementById('alert-area');
            const wrapper = document.createElement('div');
            wrapper.innerHTML = [
                `<div class="alert alert-${type} alert-dismissible" role="alert">`,
                `   <div>${message}</div>`,
                '   <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>',
                '</div>'
            ].join('');
            area.append(wrapper);
            setTimeout(() => wrapper.remove(), 3000);
        }

        showLoading(isLoading) {
            const spinner = document.getElementById('loading-overlay');
            if (isLoading) {
                spinner.classList.remove('d-none');
            } else {
                spinner.classList.add('d-none');
            }
        }
    }

    // Initialize after DOM load
    document.addEventListener('DOMContentLoaded', () => {
        window.App.main = new Application();
        window.App.main.init();
    });
})();
