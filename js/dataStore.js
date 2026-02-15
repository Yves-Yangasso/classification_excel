/**
 * DataStore.js
 * Handles in-memory storage, retrieval, and persistence of Excel data.
 * Refactored to Global Namespace + IndexedDB
 */

(function () {
    class DataStore {
        constructor() {
            this.memory = []; // Array of all row objects
            this.files = new Set(); // Set of filenames
            this.sheets = new Map(); // Map<filename, Set<sheetName>>
            this.subscribers = [];
            this.dbName = 'ExcelAppDB';
            this.storeName = 'excelData';
            this.db = null;
        }

        async initDB() {
            return new Promise((resolve, reject) => {
                const request = indexedDB.open(this.dbName, 1);

                request.onerror = (event) => {
                    console.error("Database error: " + event.target.errorCode);
                    resolve(false); // Fail gracefully, fall back to memory
                };

                request.onsuccess = (event) => {
                    this.db = event.target.result;
                    this.loadFromDB().then(() => resolve(true));
                };

                request.onupgradeneeded = (event) => {
                    const db = event.target.result;
                    if (!db.objectStoreNames.contains(this.storeName)) {
                        db.createObjectStore(this.storeName, { keyPath: "id" });
                    }
                };
            });
        }

        async loadFromDB() {
            return new Promise((resolve) => {
                if (!this.db) { resolve(); return; }

                const transaction = this.db.transaction([this.storeName], "readonly");
                const objectStore = transaction.objectStore(this.storeName);
                const request = objectStore.getAll();

                request.onsuccess = (event) => {
                    const rows = event.target.result || [];
                    if (rows.length > 0) {
                        console.log(`Loaded ${rows.length} rows from IndexedDB`);
                        this.addData(rows, false); // false = don't save back to DB trigger
                    }
                    resolve();
                };
            });
        }

        async saveToDB(rows) {
            if (!this.db) return;
            const transaction = this.db.transaction([this.storeName], "readwrite");
            const objectStore = transaction.objectStore(this.storeName);

            rows.forEach(row => {
                objectStore.put(row);
            });
        }

        async clearDB() {
            if (!this.db) return;
            const transaction = this.db.transaction([this.storeName], "readwrite");
            const objectStore = transaction.objectStore(this.storeName);
            objectStore.clear();
        }

        /**
         * Adds a new batch of data rows.
         * @param {Array} rows 
         * @param {Boolean} persist Save to IDB (default true)
         */
        addData(rows, persist = true) {
            if (!Array.isArray(rows) || rows.length === 0) return;

            // We do not define specific rules for deduplication here for simplicity,
            // assuming ID (uuid) is unique. 
            // If user re-imports same file, we might duplicate unless we check filenames.

            rows.forEach(row => {
                if (!row.id || !row.file || !row.sheet || !row.data) return;

                this.memory.push(row);

                // Update Metadata
                this.files.add(row.file.name);

                if (!this.sheets.has(row.file.name)) {
                    this.sheets.set(row.file.name, new Set());
                }
                this.sheets.get(row.file.name).add(row.sheet.name);
            });

            if (persist) {
                this.saveToDB(rows);
            }

            this.notify();
        }

        importData(fullData) {
            this.clear();
            this.addData(fullData, true);
        }

        clear() {
            this.memory = [];
            this.files.clear();
            this.sheets.clear();
            this.clearDB();
            this.notify();
        }

        getAll() {
            return this.memory;
        }

        getFiles() {
            return Array.from(this.files);
        }

        getSheets(filename) {
            if (!this.sheets.has(filename)) return [];
            return Array.from(this.sheets.get(filename));
        }

        getAllKeys(subset = null) {
            const dataToScan = subset || this.memory;
            const keys = new Set();
            dataToScan.forEach(row => {
                Object.keys(row.data).forEach(k => keys.add(k));
            });
            return Array.from(keys);
        }

        subscribe(callback) {
            this.subscribers.push(callback);
        }

        notify() {
            this.subscribers.forEach(cb => cb(this));
        }
    }

    // Expose to global namespace
    window.App = window.App || {};
    window.App.store = new DataStore();

    // Init DB immediately
    window.App.store.initDB().then(() => {
        console.log("DB Initialized");
    });
})();
