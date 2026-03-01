import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Upload, FileSpreadsheet, Clock, ArrowRight } from 'lucide-react';
import './Dashboard.css';

const Dashboard = () => {
    const { user } = useAuth();
    const [datasets, setDatasets] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchDatasets = async () => {
            try {
                const config = {
                    headers: { Authorization: `Bearer ${user.token}` }
                };
                const { data } = await axios.get('/api/dataset/list', config);
                setDatasets(data);
            } catch (error) {
                console.error('Failed to fetch datasets', error);
            } finally {
                setLoading(false);
            }
        };
        if (user) fetchDatasets();
    }, [user]);

    return (
        <div className="dashboard-container">
            <header className="dashboard-header">
                <div>
                    <h1 className="text-gradient">Hello, {user?.name}</h1>
                    <p className="text-muted mt-2">Manage and clean your datasets effortlessly.</p>
                </div>
                <Link to="/upload" className="btn btn-primary">
                    <Upload size={18} /> New Dataset
                </Link>
            </header>

            <div className="dashboard-content">
                <h2 className="section-title">Your Datasets</h2>

                {loading ? (
                    <div className="loader-container"><div className="loader"></div></div>
                ) : datasets.length === 0 ? (
                    <div className="empty-state glass-panel">
                        <FileSpreadsheet size={48} className="empty-icon text-muted" />
                        <h3>No datasets yet</h3>
                        <p className="text-muted">Upload your first CSV file to start cleaning.</p>
                        <Link to="/upload" className="btn btn-outline mt-4">Upload Now</Link>
                    </div>
                ) : (
                    <div className="datasets-grid">
                        {datasets.map(dataset => (
                            <div key={dataset._id} className="dataset-item glass-card">
                                <div className="dataset-icon-wrapper">
                                    <FileSpreadsheet className="dataset-icon" />
                                </div>
                                <div className="dataset-info">
                                    <h3 className="dataset-name" title={dataset.originalFileName}>
                                        {dataset.originalFileName}
                                    </h3>
                                    <div className="dataset-meta">
                                        <span><Clock size={14} /> {new Date(dataset.uploadDate).toLocaleDateString()}</span>
                                    </div>
                                </div>
                                <div className="dataset-actions">
                                    <Link to={`/results/${dataset._id}`} className="btn-icon">
                                        <ArrowRight size={20} />
                                    </Link>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Dashboard;
