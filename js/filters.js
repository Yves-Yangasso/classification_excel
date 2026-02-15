/**
 * Filters.js
 * Logic for filtering the dataset.
 */

(function () {
    class Filters {

        constructor() {
            this.criteria = {
                fileName: "",
                sheetName: "",
                globalSearch: "",
            };
        }

        setCriteria(newCriteria) {
            this.criteria = { ...this.criteria, ...newCriteria };
        }

        apply() {
            const allData = window.App.store.getAll();

            return allData.filter(item => {
                // 1. File Name Filter
                if (this.criteria.fileName && item.file.name !== this.criteria.fileName) {
                    return false;
                }

                // 2. Sheet Name Filter
                if (this.criteria.sheetName && item.sheet.name !== this.criteria.sheetName) {
                    return false;
                }

                // 3. Global Search (Deep search in 'data' object)
                if (this.criteria.globalSearch) {
                    const searchLower = this.criteria.globalSearch.toLowerCase();
                    const found = Object.values(item.data).some(val => {
                        return String(val).toLowerCase().includes(searchLower);
                    });
                    if (!found) return false;
                }

                return true;
            });
        }
    }

    window.App = window.App || {};
    window.App.filters = new Filters();
})();
