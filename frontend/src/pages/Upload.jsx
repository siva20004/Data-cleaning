import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { UploadCloud, File, AlertCircle, CheckCircle, ArrowRight, Settings } from 'lucide-react';
import './Upload.css';

const Upload = () => {
    const [file, setFile] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [analyzing, setAnalyzing] = useState(false);
    const [datasetId, setDatasetId] = useState(null);
    const [analysis, setAnalysis] = useState(null);

    // Cleaning options state
    const [options, setOptions] = useState({
        removeNulls: true,
        fillMissing: 'none', // none, mean, median, default
        defaultFillValue: '',
        removeDuplicates: true,
        standardizeText: false,
        lowercaseText: false,
        formatDates: true,
    });

    const [cleaning, setCleaning] = useState(false);

    const fileInputRef = useRef(null);
    const { user } = useAuth();
    const navigate = useNavigate();

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = () => {
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileSelection(e.dataTransfer.files[0]);
        }
    };

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            handleFileSelection(e.target.files[0]);
        }
    };

    const handleFileSelection = (selectedFile) => {
        if (!selectedFile.name.endsWith('.csv')) {
            toast.error('Please upload a valid CSV file');
            return;
        }
        setFile(selectedFile);
        setDatasetId(null);
        setAnalysis(null);
    };

    const handleUploadAndAnalyze = async () => {
        if (!file) return;

        setUploading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const config = {
                headers: {
                    'Content-Type': 'multipart/form-data',
                    Authorization: `Bearer ${user.token}`,
                },
            };

            // Upload
            const { data: dataset } = await axios.post('/api/dataset/upload', formData, config);
            setDatasetId(dataset._id);

            setUploading(false);
            setAnalyzing(true);

            // Analyze
            const { data: analysisData } = await axios.post(`/api/dataset/analyze/${dataset._id}`, {}, {
                headers: { Authorization: `Bearer ${user.token}` }
            });

            setAnalysis(analysisData);

            if (analysisData.isAlreadyClean) {
                toast.success('Dataset is already clean!');
            } else {
                toast.success('Analysis complete. Select cleaning options.');
            }
        } catch (error) {
            toast.error(error.response?.data?.message || 'Error occurred');
        } finally {
            setUploading(false);
            setAnalyzing(false);
        }
    };

    const handleClean = async () => {
        if (!datasetId) return;
        setCleaning(true);

        try {
            // Convert proper options
            const payload = {
                options: {
                    removeNulls: options.removeNulls,
                    fillMissing: options.fillMissing,
                    defaultFillValue: options.defaultFillValue,
                    removeDuplicates: options.removeDuplicates,
                    standardizeText: options.standardizeText,
                    lowercaseText: options.standardizeText && options.lowercaseText,
                    formatDates: options.formatDates,
                }
            };

            await axios.post(`/api/dataset/clean/${datasetId}`, payload, {
                headers: { Authorization: `Bearer ${user.token}` }
            });

            toast.success('Dataset cleaned successfully!');
            navigate(`/results/${datasetId}`);
        } catch (error) {
            toast.error(error.response?.data?.message || 'Cleaning failed');
        } finally {
            setCleaning(false);
        }
    };

    return (
        <div className="upload-container">
            <div className="upload-header">
                <h1 className="text-gradient">Upload Dataset</h1>
                <p className="text-muted">Upload your CSV file to intelligently analyze and clean it.</p>
            </div>

            <div className="upload-content">
                {!analysis ? (
                    <div className="upload-card glass-panel">
                        <div
                            className={`drop-zone ${isDragging ? 'dragging' : ''} ${file ? 'has-file' : ''}`}
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                            onClick={() => fileInputRef.current.click()}
                        >
                            <input
                                type="file"
                                ref={fileInputRef}
                                onChange={handleFileChange}
                                accept=".csv"
                                hidden
                            />

                            {!file ? (
                                <>
                                    <UploadCloud size={48} className="drop-icon text-primary" />
                                    <h3>Click or Drag & Drop</h3>
                                    <p>CSV files only (max 50MB)</p>
                                </>
                            ) : (
                                <div className="file-preview">
                                    <File size={48} className="text-primary mb-2" />
                                    <h3>{file.name}</h3>
                                    <p>{(file.size / 1024 / 1024).toFixed(2)} MB</p>

                                    <button className="btn btn-outline btn-sm mt-4" onClick={(e) => {
                                        e.stopPropagation();
                                        setFile(null);
                                    }}>
                                        Remove
                                    </button>
                                </div>
                            )}
                        </div>

                        {file && (
                            <div className="upload-actions">
                                <button
                                    className="btn btn-primary w-full"
                                    onClick={handleUploadAndAnalyze}
                                    disabled={uploading || analyzing}
                                >
                                    {uploading ? 'Uploading...' : analyzing ? 'Analyzing Dataset...' : 'Upload & Analyze Data'}
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="analysis-cleaning-view">
                        {analysis.isAlreadyClean && (
                            <div className="alert-success glass-card mb-4">
                                <CheckCircle className="alert-icon" />
                                <div>
                                    <h4>Dataset is clean!</h4>
                                    <p>We found 0 nulls, 0 duplicates, and 0 formatting issues. No cleaning required.</p>
                                </div>
                            </div>
                        )}

                        <div className="analysis-summary glass-panel mb-4">
                            <h2><AlertCircle size={20} /> Analysis Report</h2>
                            <div className="stats-grid">
                                <div className="stat-box">
                                    <span className="stat-label">Total Rows</span>
                                    <span className="stat-value">{analysis.rowsBefore}</span>
                                </div>
                                <div className="stat-box">
                                    <span className="stat-label">Total Columns</span>
                                    <span className="stat-value">{analysis.colsBefore}</span>
                                </div>
                                <div className="stat-box highlight-warning">
                                    <span className="stat-label">Null/Blank Values</span>
                                    <span className="stat-value">{analysis.nullCount}</span>
                                </div>
                                <div className="stat-box highlight-warning">
                                    <span className="stat-label">Duplicate Rows</span>
                                    <span className="stat-value">{analysis.duplicateCount}</span>
                                </div>
                            </div>

                            {((analysis.numericColumnsDetected && analysis.numericColumnsDetected.length > 0) ||
                                (analysis.dateColumnsDetected && analysis.dateColumnsDetected.length > 0)) && (
                                    <div className="detected-types mt-4 p-4 glass-card" style={{ padding: '1.5rem' }}>
                                        <h4 className="mb-2" style={{ marginBottom: '1rem' }}>Automatically Detected Data Types</h4>
                                        <div style={{ display: 'flex', gap: '2rem' }}>
                                            {analysis.numericColumnsDetected?.length > 0 && (
                                                <div>
                                                    <span className="text-muted" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>Numeric Columns:</span>
                                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                                                        {analysis.numericColumnsDetected.map(c => (
                                                            <span key={c} style={{ background: 'rgba(59, 130, 246, 0.2)', color: '#60a5fa', border: '1px solid rgba(59, 130, 246, 0.4)', padding: '0.25rem 0.75rem', borderRadius: '4px', fontSize: '0.85rem' }}>{c}</span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                            {analysis.dateColumnsDetected?.length > 0 && (
                                                <div>
                                                    <span className="text-muted" style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>Date Columns:</span>
                                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                                                        {analysis.dateColumnsDetected.map(c => (
                                                            <span key={c} style={{ background: 'rgba(16, 185, 129, 0.2)', color: '#34d399', border: '1px solid rgba(16, 185, 129, 0.4)', padding: '0.25rem 0.75rem', borderRadius: '4px', fontSize: '0.85rem' }}>{c}</span>
                                                        ))}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                            <div className="preview-table-container mt-4">
                                <h3>Data Preview (First 10 rows)</h3>
                                {analysis.sample && analysis.sample.length > 0 && (
                                    <table className="data-table">
                                        <thead>
                                            <tr>
                                                {Object.keys(analysis.sample[0]).map((key) => (
                                                    <th key={key}>{key}</th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {analysis.sample.map((row, idx) => (
                                                <tr key={idx}>
                                                    {Object.values(row).map((val, i) => (
                                                        <td key={i}>{val}</td>
                                                    ))}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>

                        {!analysis.isAlreadyClean && (
                            <div className="options-card glass-panel">
                                <h2 className="mb-4"><Settings size={20} /> Cleaning Options</h2>

                                <div className="options-grid">
                                    <div className="option-group">
                                        <label className="checkbox-label">
                                            <input type="checkbox" checked={options.removeNulls}
                                                onChange={(e) => setOptions({ ...options, removeNulls: e.target.checked })} />
                                            <span className="checkbox-text">Remove Null/Blank Rows</span>
                                        </label>
                                    </div>

                                    <div className="option-group complex-option">
                                        <label className="checkbox-label">
                                            <input type="checkbox" checked={options.fillMissing !== 'none'}
                                                onChange={(e) => setOptions({ ...options, fillMissing: e.target.checked ? 'mean' : 'none' })} />
                                            <span className="checkbox-text">Handle Missing Data</span>
                                        </label>

                                        {options.fillMissing !== 'none' && (
                                            <div className="sub-options pl-4 mt-2">
                                                <select className="form-control" value={options.fillMissing}
                                                    onChange={(e) => setOptions({ ...options, fillMissing: e.target.value })}>
                                                    <option value="mean">Fill with Mean (Numeric)</option>
                                                    <option value="median">Fill with Median (Numeric)</option>
                                                    <option value="default">Replace with Default Value</option>
                                                </select>

                                                {options.fillMissing === 'default' && (
                                                    <input type="text" className="form-control mt-2" placeholder="Default value"
                                                        value={options.defaultFillValue} onChange={(e) => setOptions({ ...options, defaultFillValue: e.target.value })} />
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    <div className="option-group">
                                        <label className="checkbox-label">
                                            <input type="checkbox" checked={options.removeDuplicates}
                                                onChange={(e) => setOptions({ ...options, removeDuplicates: e.target.checked })} />
                                            <span className="checkbox-text">Remove Duplicate Rows</span>
                                        </label>
                                    </div>

                                    <div className="option-group complex-option">
                                        <label className="checkbox-label">
                                            <input type="checkbox" checked={options.standardizeText}
                                                onChange={(e) => setOptions({ ...options, standardizeText: e.target.checked })} />
                                            <span className="checkbox-text">Standardize Text (Trim Spaces)</span>
                                        </label>
                                        {options.standardizeText && (
                                            <div className="sub-options pl-4 mt-2">
                                                <label className="checkbox-label">
                                                    <input type="checkbox" checked={options.lowercaseText}
                                                        onChange={(e) => setOptions({ ...options, lowercaseText: e.target.checked })} />
                                                    <span className="checkbox-text">Convert to lowercase</span>
                                                </label>
                                            </div>
                                        )}
                                    </div>

                                    <div className="option-group">
                                        <label className="checkbox-label">
                                            <input type="checkbox" checked={options.formatDates}
                                                onChange={(e) => setOptions({ ...options, formatDates: e.target.checked })} />
                                            <span className="checkbox-text">Auto-format Dates to ISO (YYYY-MM-DD)</span>
                                        </label>
                                    </div>
                                </div>

                                <button
                                    className="btn btn-primary w-full mt-4"
                                    onClick={handleClean}
                                    disabled={cleaning}
                                >
                                    {cleaning ? 'Cleaning Data...' : 'Apply Options & Clean'} <ArrowRight size={18} />
                                </button>
                            </div>
                        )}

                        {analysis.isAlreadyClean && (
                            <button
                                className="btn btn-primary w-full mt-4"
                                onClick={() => navigate(`/results/${datasetId}`)}
                            >
                                Go to Dataset Results <ArrowRight size={18} />
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Upload;
