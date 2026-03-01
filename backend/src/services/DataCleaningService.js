const fs = require('fs');
const csv = require('csv-parser');

const fixColumnNames = (headers) => {
    return headers.map(h =>
        h.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '')
    );
};

const parseCSV = (filePath) => {
    return new Promise((resolve, reject) => {
        const results = [];
        let headersFixed = false;
        let finalHeaders = [];

        fs.createReadStream(filePath)
            .pipe(csv({
                mapHeaders: ({ header }) => {
                    const cleanH = header.trim().toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
                    return cleanH;
                }
            }))
            .on('data', (data) => {
                // Remove fully empty rows on read
                const hasValue = Object.values(data).some(v => v !== null && v !== undefined && String(v).trim() !== '');
                if (hasValue) {
                    results.push(data);
                }
            })
            .on('end', () => {
                // Post-read: remove fully empty columns
                if (results.length > 0) {
                    const keys = Object.keys(results[0]);
                    const emptyKeys = keys.filter(k => results.every(r => r[k] === null || r[k] === undefined || String(r[k]).trim() === ''));

                    if (emptyKeys.length > 0) {
                        results.forEach(row => {
                            emptyKeys.forEach(k => delete row[k]);
                        });
                    }
                }
                resolve(results);
            })
            .on('error', (error) => reject(error));
    });
};

const writeCSV = (filePath, headers, data) => {
    return new Promise((resolve, reject) => {
        try {
            const escape = (str) => {
                if (str === null || str === undefined) return '';
                const stringified = String(str);
                if (stringified.includes(',') || stringified.includes('"') || stringified.includes('\n')) {
                    return `"${stringified.replace(/"/g, '""')}"`;
                }
                return stringified;
            };

            const headerLine = headers.map(escape).join(',') + '\n';
            const body = data.map((row) => {
                return headers.map((header) => escape(row[header])).join(',');
            }).join('\n');

            fs.writeFileSync(filePath, headerLine + body, 'utf8');
            resolve();
        } catch (err) {
            reject(err);
        }
    });
};

const analyze = async (filePath) => {
    const data = await parseCSV(filePath);
    if (data.length === 0) return { nullCount: 0, duplicateCount: 0, formattingIssues: 0, sample: [] };

    const headers = Object.keys(data[0]);
    let nullCount = 0;
    let formattingIssues = 0;
    const rowHash = new Set();
    let duplicateCount = 0;

    data.forEach((row) => {
        // Check nulls
        headers.forEach((h) => {
            const val = row[h];
            if (val === null || val === undefined || String(val).trim() === '') {
                nullCount++;
            }
        });

        // Check duplicates
        const str = JSON.stringify(row);
        if (rowHash.has(str)) {
            duplicateCount++;
        } else {
            rowHash.add(str);
        }

        // Check inconsistent casing or spacing (simple heuristics)
        headers.forEach((h) => {
            const val = row[h];
            if (typeof val === 'string' && val.trim() !== val) formattingIssues++;
        });
    });

    // Type detection (Numbers)
    const numericCols = [];
    headers.forEach(h => {
        let numericCount = 0;
        let totalValCount = 0;
        data.forEach(r => {
            if (r[h] && String(r[h]).trim() !== '') {
                totalValCount++;
                if (!isNaN(Number(r[h]))) numericCount++;
            }
        });
        if (totalValCount > 0 && numericCount / totalValCount > 0.8) {
            numericCols.push(h);
        }
    });

    // Type detection (Dates)
    const dateCols = [];
    headers.forEach(h => {
        if (numericCols.includes(h)) return; // Don't treat purely numbers as dates
        let dateCount = 0;
        let totalValCount = 0;
        data.forEach(r => {
            if (r[h] && String(r[h]).trim() !== '') {
                totalValCount++;
                if (!isNaN(Date.parse(r[h]))) dateCount++;
            }
        });
        if (totalValCount > 0 && dateCount / totalValCount > 0.8) {
            dateCols.push(h);
        }
    });

    return {
        rowsBefore: data.length,
        colsBefore: headers.length,
        nullCount,
        duplicateCount,
        formattingIssues,
        numericColumnsDetected: numericCols,
        dateColumnsDetected: dateCols,
        sample: data.slice(0, 10), // Top 10 rows for preview
    };
};

const clean = async (filePath, cleanedFilePath, options) => {
    let data = await parseCSV(filePath);
    if (data.length === 0) return {};

    const rowsBefore = data.length;
    const colsBefore = Object.keys(data[0]).length;
    const headers = Object.keys(data[0]);

    let nullsRemoved = 0;
    let duplicatesRemoved = 0;

    // 1. Remove Null Values
    if (options.removeNulls) {
        const newData = [];
        data.forEach(row => {
            let hasNull = false;
            headers.forEach(h => {
                const val = row[h];
                if (val === null || val === undefined || String(val).trim() === '') {
                    hasNull = true;
                }
            });
            if (!hasNull) {
                newData.push(row);
            } else {
                nullsRemoved++;
            }
        });
        data = newData;
    }

    // 2. Fill Missing Values
    if (options.fillMissing && options.fillMissing !== 'none') {
        headers.forEach(h => {
            // determine if column is numeric
            let isNum = true;
            let sum = 0;
            let count = 0;
            const validVals = [];

            data.forEach(row => {
                const val = row[h];
                if (val !== null && val !== undefined && String(val).trim() !== '') {
                    if (isNaN(Number(val))) isNum = false;
                    else {
                        sum += Number(val);
                        count++;
                        validVals.push(Number(val));
                    }
                }
            });

            const mean = count > 0 ? sum / count : 0;
            validVals.sort((a, b) => a - b);
            const median = count > 0 ? (count % 2 !== 0 ? validVals[Math.floor(count / 2)] : (validVals[count / 2 - 1] + validVals[count / 2]) / 2) : 0;

            data.forEach(row => {
                const val = row[h];
                if (val === null || val === undefined || String(val).trim() === '') {
                    nullsRemoved++; // counting filled as 'handled nulls'
                    if (isNum && options.fillMissing === 'mean') row[h] = mean;
                    if (isNum && options.fillMissing === 'median') row[h] = median;
                    if (options.fillMissing === 'default' && options.defaultFillValue) {
                        row[h] = options.defaultFillValue;
                    }
                }
            });
        });
    }

    // 3. Remove Duplicates
    if (options.removeDuplicates) {
        const newData = [];
        const rowHash = new Set();
        data.forEach(row => {
            const str = JSON.stringify(row);
            if (!rowHash.has(str)) {
                newData.push(row);
                rowHash.add(str);
            } else {
                duplicatesRemoved++;
            }
        });
        data = newData;
    }

    // 4. Standardize Text
    if (options.standardizeText) {
        data.forEach(row => {
            headers.forEach(h => {
                if (row[h] && typeof row[h] === 'string') {
                    // trim spaces and optionally lowercase
                    row[h] = row[h].trim().replace(/\s+/g, ' ');
                    if (options.lowercaseText) row[h] = row[h].toLowerCase();
                }
            });
        });
    }

    // 5. Format Dates
    if (options.formatDates) {
        headers.forEach(h => {
            let dateCount = 0;
            let totalValCount = 0;
            data.forEach(r => {
                if (r[h] && String(r[h]).trim() !== '') {
                    totalValCount++;
                    if (isNaN(Number(r[h])) && !isNaN(Date.parse(r[h]))) dateCount++;
                }
            });

            const isDateCol = (totalValCount > 0 && dateCount / totalValCount > 0.8);

            if (isDateCol) {
                data.forEach(row => {
                    if (row[h] && isNaN(Number(row[h]))) {
                        const d = new Date(row[h]);
                        if (!isNaN(d.getTime())) {
                            row[h] = d.toISOString().split('T')[0]; // YYYY-MM-DD
                        }
                    }
                });
            }
        });
    }

    await writeCSV(cleanedFilePath, headers, data);

    return {
        rowsBefore,
        rowsAfter: data.length,
        colsBefore,
        colsAfter: headers.length,
        nullsRemoved,
        duplicatesRemoved,
        preview: data.slice(0, 10)
    };
};

const getPreview = async (filePath) => {
    const data = await parseCSV(filePath);
    return data.slice(0, 10);
};

module.exports = {
    analyze,
    clean,
    getPreview
};
