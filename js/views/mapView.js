/**
 * MapView.js
 * Manages Leaflet Map with country filtering.
 */
(function () {
    class MapView {
        constructor() {
            this.map = null;
            this.markers = null;
            this.selectedCountries = new Set(); // Empty = show all
        }

        init() {
            // Event listener for country filter button
            document.getElementById('btn-country-filter').addEventListener('click', () => {
                this.showCountryFilter();
            });
        }

        extractCountryFromData(rowData) {
            // Try to find country in common column names
            const countryKeys = ['country', 'pays', 'nation', 'pais'];
            for (const key of Object.keys(rowData.data)) {
                if (countryKeys.includes(key.toLowerCase())) {
                    return rowData.data[key];
                }
            }
            return null;
        }

        getAllCountries() {
            const data = window.App.store.getAll();
            const countries = new Set();
            
            data.forEach(item => {
                const country = this.extractCountryFromData(item);
                if (country && country.trim() !== '') {
                    countries.add(country.trim());
                }
            });
            
            return Array.from(countries).sort();
        }

        showCountryFilter() {
            const countries = this.getAllCountries();
            
            if (countries.length === 0) {
                alert('Aucune colonne "pays" détectée dans les données. Recherchez: country, pays, nation, pais');
                return;
            }

            const modalHtml = `
                <div class="modal fade" id="countryFilterModal" tabindex="-1">
                    <div class="modal-dialog modal-dialog-scrollable">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title">
                                    <i class="bi bi-globe"></i> Filtrer par Pays
                                </h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                            </div>
                            <div class="modal-body">
                                <div class="alert alert-info small">
                                    <i class="bi bi-info-circle"></i> Sélectionnez les pays à afficher sur la carte. 
                                    Si aucun n'est sélectionné, tous les pays seront affichés.
                                </div>
                                <div class="mb-3">
                                    <button class="btn btn-sm btn-outline-primary me-2" id="select-all-countries">
                                        <i class="bi bi-check-all"></i> Tout sélectionner
                                    </button>
                                    <button class="btn btn-sm btn-outline-secondary" id="deselect-all-countries">
                                        <i class="bi bi-x"></i> Tout désélectionner
                                    </button>
                                </div>
                                <div class="list-group" style="max-height: 400px; overflow-y: auto;">
                                    ${countries.map(country => `
                                        <label class="list-group-item">
                                            <input class="form-check-input me-2 country-checkbox" type="checkbox" 
                                                value="${country}" 
                                                ${this.selectedCountries.size === 0 || this.selectedCountries.has(country) ? 'checked' : ''}>
                                            ${country}
                                        </label>
                                    `).join('')}
                                </div>
                            </div>
                            <div class="modal-footer">
                                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Annuler</button>
                                <button type="button" class="btn btn-primary" id="apply-country-filter">Appliquer</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;

            const existing = document.getElementById('countryFilterModal');
            if (existing) existing.remove();

            document.body.insertAdjacentHTML('beforeend', modalHtml);
            const modal = new bootstrap.Modal(document.getElementById('countryFilterModal'));
            
            // Select/Deselect all buttons
            document.getElementById('select-all-countries').addEventListener('click', () => {
                document.querySelectorAll('.country-checkbox').forEach(cb => cb.checked = true);
            });
            
            document.getElementById('deselect-all-countries').addEventListener('click', () => {
                document.querySelectorAll('.country-checkbox').forEach(cb => cb.checked = false);
            });

            document.getElementById('apply-country-filter').addEventListener('click', () => {
                this.selectedCountries.clear();
                
                const checkedBoxes = document.querySelectorAll('.country-checkbox:checked');
                
                // If all are checked or none are checked, show all (selectedCountries empty)
                if (checkedBoxes.length === 0 || checkedBoxes.length === countries.length) {
                    this.selectedCountries.clear();
                } else {
                    checkedBoxes.forEach(cb => {
                        this.selectedCountries.add(cb.value);
                    });
                }
                
                modal.hide();
                this.render();
            });

            modal.show();
        }

        render() {
            if (!this.map) {
                this.map = L.map('map-container').setView([0, 0], 2);
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '&copy; OpenStreetMap contributors'
                }).addTo(this.map);
                this.markers = L.layerGroup().addTo(this.map);
            }

            setTimeout(() => {
                this.map.invalidateSize();
            }, 100);

            this.markers.clearLayers();

            let data = window.App.filters.apply(window.App.store.getAll());

            // Apply country filter
            if (this.selectedCountries.size > 0) {
                data = data.filter(item => {
                    const country = this.extractCountryFromData(item);
                    return country && this.selectedCountries.has(country.trim());
                });
            }

            const validPoints = [];

            data.forEach(item => {
                let lat = null, lng = null;
                const latKey = Object.keys(item.data).find(k => ['lat', 'latitude'].includes(k.toLowerCase()));
                const lngKey = Object.keys(item.data).find(k => ['lon', 'lng', 'long', 'longitude'].includes(k.toLowerCase()));

                if (latKey && lngKey) {
                    lat = parseFloat(item.data[latKey]);
                    lng = parseFloat(item.data[lngKey]);
                }

                if (lat && lng && !isNaN(lat) && !isNaN(lng)) {
                    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
                        const marker = L.marker([lat, lng]);

                        let popupContent = `<div style="max-width: 300px;">`;
                        popupContent += `<b>${item.file.name} / ${item.sheet.name}</b><br><br>`;
                        popupContent += `<table class="table table-sm table-bordered">`;
                        
                        Object.entries(item.data).slice(0, 10).forEach(([k, v]) => {
                            popupContent += `<tr><td class="fw-bold">${k}</td><td>${v}</td></tr>`;
                        });
                        
                        popupContent += `</table></div>`;

                        marker.bindPopup(popupContent);
                        this.markers.addLayer(marker);
                        validPoints.push([lat, lng]);
                    }
                }
            });

            if (validPoints.length > 0) {
                const bounds = L.latLngBounds(validPoints);
                this.map.fitBounds(bounds, { padding: [50, 50] });
            } else {
                // Show message if no points after filtering
                if (this.selectedCountries.size > 0) {
                    console.log('Aucun point géographique trouvé pour les pays sélectionnés');
                }
            }

            // Update button to show active filter
            const btnCountryFilter = document.getElementById('btn-country-filter');
            if (this.selectedCountries.size > 0) {
                btnCountryFilter.classList.remove('btn-outline-primary');
                btnCountryFilter.classList.add('btn-primary');
                btnCountryFilter.innerHTML = `<i class="bi bi-funnel-fill me-1"></i> Pays (${this.selectedCountries.size})`;
            } else {
                btnCountryFilter.classList.remove('btn-primary');
                btnCountryFilter.classList.add('btn-outline-primary');
                btnCountryFilter.innerHTML = `<i class="bi bi-funnel me-1"></i> Filtrer Pays`;
            }
        }
    }

    window.App = window.App || {};
    window.App.mapView = new MapView();
})();