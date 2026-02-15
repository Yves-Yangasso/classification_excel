/**
 * ExcelLoader.js
 * Handles reading Excel files and transforming them into the app's JSON format.
 */

(function () {
    class ExcelLoader {

        constructor() {
            this.reader = new FileReader();
        }

        /**
         * Process a list of "File" objects from the input.
         * @param {FileList} files 
         * @param {Function} onProgress Optional callback for progress
         */
        async processFiles(files, onProgress) {
            if (!files || files.length === 0) return;

            // Convert FileList to Array
            const fileList = Array.from(files);
            const validExtensions = ['.xlsx', '.xls', '.csv'];

            const validFiles = fileList.filter(file => {
                const name = file.name.toLowerCase();
                return validExtensions.some(ext => name.endsWith(ext)) && !name.startsWith('~$');
            });

            if (validFiles.length === 0) {
                alert("Aucun fichier valide sélectionné.");
                return;
            }

            // Report loading start
            if (onProgress) onProgress(true);

            // Process sequentially or parallel? Parallel is faster but might freeze UI if huge.
            // Let's do promises.

            try {
                // We use a helper to track completion for updates if needed, 
                // but Promise.all is sufficient for the "done" state.
                const allPromises = validFiles.map(file => this.readFile(file));
                const results = await Promise.all(allPromises);

                // results is an array of arrays of rows. Flatten it.
                const flatRows = results.flat();
                window.App.store.addData(flatRows);

                return flatRows.length;
            } catch (error) {
                console.error("Error reading files:", error);
                throw error;
            } finally {
                if (onProgress) onProgress(false); // Stop loading
            }
        }

        readFile(file) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();

                reader.onload = (e) => {
                    const data = new Uint8Array(e.target.result);
                    try {
                        const workbook = XLSX.read(data, { type: 'array' });
                        const rows = this.parseWorkbook(workbook, file);
                        resolve(rows);
                    } catch (err) {
                        reject(err);
                    }
                };

                reader.onerror = (err) => reject(err);
                reader.readAsArrayBuffer(file);
            });
        }

        parseWorkbook(workbook, file) {
            const processedRows = [];
            const lastModified = new Date(file.lastModified).toISOString().split('T')[0];

            workbook.SheetNames.forEach((sheetName, index) => {
                const worksheet = workbook.Sheets[sheetName];
                const rawData = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

                rawData.forEach((row, rowIndex) => {
                    const memoryItem = {
                        id: crypto.randomUUID(),
                        file: {
                            name: file.name,
                            lastModified: lastModified
                        },
                        sheet: {
                            name: sheetName,
                            index: index
                        },
                        rowIndex: rowIndex + 2,
                        data: row
                    };

                    processedRows.push(memoryItem);
                });
            });

            return processedRows;
        }
    }

    window.App = window.App || {};
    window.App.loader = new ExcelLoader();
})();
