import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Download, ArrowLeft, BarChart3, Info, PieChart as PieChartIcon } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import './Results.css';

const Results = () => {
    const { id } = useParams();
    const { user } = useAuth();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showQualityVis, setShowQualityVis] = useState(false);

    useEffect(() => {
        const fetchDataset = async () => {
            try {
                const config = { headers: { Authorization: `Bearer ${user.token}` } };
                const response = await axios.get(`/api/dataset/${id}`, config);
                setData(response.data);
            } catch (error) {
                console.error('Error fetching dataset', error);
            } finally {
                setLoading(false);
            }
        };
        fetchDataset();
    }, [id, user]);

    const handleDownload = () => {
        window.open(`http://localhost:5000/api/dataset/download/${id}?token=${user.token}`, '_blank');
    };

    if (loading) return <div className="loader-container"><div className="loader"></div></div>;
    if (!data) return <div className="empty-state"><h3>Dataset not found</h3></div>;

    const { dataset, preview } = data;
    const s = dataset.stats || {};
    const isCleaned = !!dataset.cleanedFileName;

    return (
        <div className="results-container">
            <Link to="/dashboard" className="btn btn-outline btn-sm mb-4" style={{ display: 'inline-flex' }}>
                <ArrowLeft size={16} /> Back to Dashboard
            </Link>

            <div className="results-header glass-panel mb-4">
                <div>
                    <h1 className="text-gradient mb-2">{dataset.originalFileName}</h1>
                    <p className="text-muted">
                        Uploaded on {new Date(dataset.uploadDate).toLocaleString()}
                    </p>
                </div>
                <button className="btn btn-primary" onClick={handleDownload}>
                    <Download size={18} /> Download CSV
                </button>
            </div>

            {isCleaned && (
                <div className="stats-comparison mb-4">
                    <h2 className="section-title"><BarChart3 size={20} className="inline-icon" /> Cleaning Summary</h2>
                    <div className="stats-grid">
                        <div className="stat-box">
                            <span className="stat-label">Rows Remaining</span>
                            <span className="stat-value">{s.rowsAfter} <span className="text-muted text-sm">/ {s.rowsBefore}</span></span>
                        </div>
                        <div className="stat-box">
                            <span className="stat-label">Columns</span>
                            <span className="stat-value">{s.colsAfter}</span>
                        </div>
                        <div className="stat-box highlight-success">
                            <span className="stat-label">Nulls Handled</span>
                            <span className="stat-value">{s.nullsRemoved || 0}</span>
                        </div>
                        <div className="stat-box highlight-success">
                            <span className="stat-label">Duplicates Removed</span>
                            <span className="stat-value">{s.duplicatesRemoved || 0}</span>
                        </div>
                    </div>
                </div>
            )}

            <div className="preview-section glass-panel">
                <h2 className="section-title"><Info size={20} className="inline-icon" /> Data Preview (First 10 Rows)</h2>

                {preview && preview.length > 0 ? (
                    <div className="preview-table-container">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    {Object.keys(preview[0]).map(key => (
                                        <th key={key}>{key}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {preview.map((row, idx) => (
                                    <tr key={idx}>
                                        {Object.values(row).map((val, i) => (
                                            <td key={i}>{val !== null && val !== undefined ? String(val) : <em>null</em>}</td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="text-muted">No data available for preview.</p>
                )}
            </div>

            {isCleaned && (
                <div style={{ textAlign: 'center', marginTop: '2rem', marginBottom: '1rem' }}>
                    <button
                        className="btn"
                        style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}
                        onClick={() => setShowQualityVis(!showQualityVis)}
                    >
                        <PieChartIcon size={18} style={{ marginRight: '8px', verticalAlign: 'middle', display: 'inline-block' }} />
                        <span style={{ verticalAlign: 'middle' }}>
                            {showQualityVis ? 'Hide Data Quality Visualization' : 'Show Data Quality Visualization'}
                        </span>
                    </button>
                </div>
            )}

            {showQualityVis && isCleaned && (
                <div className="visualization-section glass-panel mt-4" style={{ animation: 'fadeIn 0.5s ease-out' }}>
                    <h2 className="section-title"><BarChart3 size={20} className="inline-icon" /> Data Quality Visualization</h2>

                    <div className="charts-grid-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '2rem', marginTop: '1.5rem' }}>
                        <div className="chart-box" style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '1.5rem', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
                            <h3 className="chart-title" style={{ textAlign: 'center', marginBottom: '1.5rem', fontSize: '1.1rem', color: 'var(--text-light)' }}>Reduction in Rows</h3>
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={[{ name: 'Before Clean', count: s.rowsBefore }, { name: 'After Clean', count: s.rowsAfter }]}>
                                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} vertical={false} />
                                    <XAxis dataKey="name" stroke="var(--text-muted)" tick={{ fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                                    <YAxis stroke="var(--text-muted)" tick={{ fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                                    <Tooltip contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff' }} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                                    <Bar dataKey="count" fill="url(#colorUv)" radius={[6, 6, 0, 0]} name="Row Count" barSize={60}>
                                        {
                                            [{ name: 'Before Clean', count: s.rowsBefore }, { name: 'After Clean', count: s.rowsAfter }].map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={index === 0 ? '#64748b' : '#3b82f6'} />
                                            ))
                                        }
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        </div>

                        {((s.nullsRemoved > 0) || (s.duplicatesRemoved > 0)) && (
                            <div className="chart-box" style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '1.5rem', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
                                <h3 className="chart-title" style={{ textAlign: 'center', marginBottom: '1.5rem', fontSize: '1.1rem', color: 'var(--text-light)' }}>Data Quality Issues Resolved</h3>
                                <ResponsiveContainer width="100%" height={300}>
                                    <PieChart>
                                        <Pie
                                            data={[
                                                { name: 'Null Values Removed', value: s.nullsRemoved || 0 },
                                                { name: 'Duplicates Removed', value: s.duplicatesRemoved || 0 }
                                            ].filter(item => item.value > 0)}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={100}
                                            paddingAngle={5}
                                            dataKey="value"
                                            label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                                            labelLine={true}
                                        >
                                            <Cell fill="#ef4444" />
                                            <Cell fill="#f59e0b" />
                                        </Pie>
                                        <Tooltip contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff' }} itemStyle={{ color: '#fff' }} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Results;
