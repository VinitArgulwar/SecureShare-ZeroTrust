import { API_BASE_URL } from "../config";
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

function AdminDashboard() {
    const [activeTab, setActiveTab] = useState("overview");
    const [users, setUsers] = useState([]);
    const [files, setFiles] = useState([]);
    const [logs, setLogs] = useState([]);
    const [stats, setStats] = useState({ totalFiles: 0, totalUsers: 0, totalBytes: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [actionLoading, setActionLoading] = useState(null);

    const navigate = useNavigate();
    const token = localStorage.getItem("token");

    // Enforce frontend admin check
    useEffect(() => {
        const userStr = localStorage.getItem("user");
        const currentUser = userStr ? JSON.parse(userStr) : null;
        
        if (!token || !currentUser || currentUser.role !== "admin") {
            setError("Access denied. Admin privileges required.");
            setLoading(false);
            setTimeout(() => {
                navigate("/dashboard");
            }, 3000);
        } else {
            fetchAllAdminData();
        }
    }, [token, navigate]);

    const fetchAllAdminData = async () => {
        setLoading(true);
        setError("");
        try {
            const headers = { Authorization: `Bearer ${token}` };
            
            const [usersRes, filesRes, statsRes, logsRes] = await Promise.all([
                axios.get(`${API_BASE_URL}/api/admin/users`, { headers }),
                axios.get(`${API_BASE_URL}/api/admin/files`, { headers }),
                axios.get(`${API_BASE_URL}/api/admin/storage`, { headers }),
                axios.get(`${API_BASE_URL}/api/admin/logs`, { headers })
            ]);

            setUsers(usersRes.data);
            setFiles(filesRes.data);
            setStats(statsRes.data);
            setLogs(logsRes.data);
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.message || "Failed to load admin dashboard data.");
        } finally {
            setLoading(false);
        }
    };

    const handleBlockToggle = async (userId) => {
        setActionLoading(userId);
        try {
            const headers = { Authorization: `Bearer ${token}` };
            const res = await axios.put(`${API_BASE_URL}/api/admin/users/${userId}/block`, {}, { headers });
            
            alert(res.data.message);
            // Refresh
            fetchAllAdminData();
        } catch (err) {
            alert(err.response?.data?.message || "Action failed");
        } finally {
            setActionLoading(null);
        }
    };

    const handleUserDelete = async (userId) => {
        const confirmed = window.confirm("Are you absolutely sure you want to delete this user? Their uploaded files metadata will also be removed.");
        if (!confirmed) return;

        setActionLoading(userId);
        try {
            const headers = { Authorization: `Bearer ${token}` };
            const res = await axios.delete(`${API_BASE_URL}/api/admin/users/${userId}`, { headers });
            
            alert(res.data.message);
            fetchAllAdminData();
        } catch (err) {
            alert(err.response?.data?.message || "Action failed");
        } finally {
            setActionLoading(null);
        }
    };

    const formatSize = (bytes) => {
        if (!bytes) return "0 Bytes";
        const k = 1024;
        const sizes = ["Bytes", "KB", "MB", "GB"];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
    };

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
    };

    if (error && error.includes("Access denied")) {
        return (
            <div className="login-page">
                <div className="login-container" style={{ textAlign: "center" }}>
                    <h2 style={{ color: "red" }}>Access Denied</h2>
                    <p>{error}</p>
                    <p>Redirecting to user dashboard...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="files-page">
            <nav className="dashboard-navbar">
                <h1>SecureShare Admin</h1>
                <div className="nav-links">
                    <Link to="/dashboard">Dashboard</Link>
                    <Link to="/files">My Files</Link>
                    <Link to="/shared">Shared</Link>
                    <Link to="/admin" className="active">Admin Panel</Link>
                    <Link to="/login" onClick={handleLogout}>Logout</Link>
                </div>
            </nav>

            <main className="files-content" style={{ marginTop: "20px" }}>
                <div className="files-header">
                    <div>
                        <h2>Admin Control Center</h2>
                        <p>Monitor users, total storage size, and real-time security events.</p>
                    </div>
                    <button onClick={fetchAllAdminData} disabled={loading} className="upload-button">
                        {loading ? "Refreshing..." : "↻ Refresh Data"}
                    </button>
                </div>

                {/* Tabs Selector */}
                <div style={{ display: "flex", gap: "10px", margin: "20px 0", borderBottom: "1px solid var(--border)", paddingBottom: "10px" }}>
                    <button 
                        onClick={() => setActiveTab("overview")} 
                        style={{ background: activeTab === "overview" ? "var(--primary)" : "transparent", color: "white", border: "1px solid var(--border)", padding: "10px 15px", borderRadius: "6px", cursor: "pointer" }}
                    >
                        Overview
                    </button>
                    <button 
                        onClick={() => setActiveTab("users")} 
                        style={{ background: activeTab === "users" ? "var(--primary)" : "transparent", color: "white", border: "1px solid var(--border)", padding: "10px 15px", borderRadius: "6px", cursor: "pointer" }}
                    >
                        Users ({users.length})
                    </button>
                    <button 
                        onClick={() => setActiveTab("files")} 
                        style={{ background: activeTab === "files" ? "var(--primary)" : "transparent", color: "white", border: "1px solid var(--border)", padding: "10px 15px", borderRadius: "6px", cursor: "pointer" }}
                    >
                        System Files ({files.length})
                    </button>
                    <button 
                        onClick={() => setActiveTab("logs")} 
                        style={{ background: activeTab === "logs" ? "var(--primary)" : "transparent", color: "white", border: "1px solid var(--border)", padding: "10px 15px", borderRadius: "6px", cursor: "pointer" }}
                    >
                        Security Logs ({logs.length})
                    </button>
                </div>

                {loading ? (
                    <div style={{ textAlign: "center", padding: "40px" }}>Loading data from server...</div>
                ) : (
                    <div>
                        {/* 1. OVERVIEW TAB */}
                        {activeTab === "overview" && (
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "20px", marginTop: "20px" }}>
                                <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", padding: "20px", borderRadius: "10px", textAlign: "center" }}>
                                    <h3 style={{ color: "var(--text-muted)", fontSize: "14px", textTransform: "uppercase" }}>Total Registered Users</h3>
                                    <p style={{ fontSize: "36px", fontWeight: "bold", color: "var(--primary)", marginTop: "10px" }}>{stats.totalUsers}</p>
                                </div>
                                <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", padding: "20px", borderRadius: "10px", textAlign: "center" }}>
                                    <h3 style={{ color: "var(--text-muted)", fontSize: "14px", textTransform: "uppercase" }}>Total Uploaded Files</h3>
                                    <p style={{ fontSize: "36px", fontWeight: "bold", color: "var(--success)", marginTop: "10px" }}>{stats.totalFiles}</p>
                                </div>
                                <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", padding: "20px", borderRadius: "10px", textAlign: "center" }}>
                                    <h3 style={{ color: "var(--text-muted)", fontSize: "14px", textTransform: "uppercase" }}>Total Cloud Storage Used</h3>
                                    <p style={{ fontSize: "36px", fontWeight: "bold", color: "#f59e0b", marginTop: "10px" }}>{formatSize(stats.totalBytes)}</p>
                                </div>
                            </div>
                        )}

                        {/* 2. USERS TAB */}
                        {activeTab === "users" && (
                            <div className="files-table-container">
                                <table className="files-table">
                                    <thead>
                                        <tr>
                                            <th>Name</th>
                                            <th>Email</th>
                                            <th>Role</th>
                                            <th>Status</th>
                                            <th>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {users.map(u => (
                                            <tr key={u._id}>
                                                <td><strong>{u.name}</strong></td>
                                                <td>{u.email}</td>
                                                <td>
                                                    <span style={{ background: u.role === "admin" ? "var(--primary)" : "#475569", padding: "2px 8px", borderRadius: "4px", fontSize: "12px", color: "white" }}>
                                                        {u.role}
                                                    </span>
                                                </td>
                                                <td>
                                                    <span style={{ color: u.blocked ? "red" : u.verified ? "var(--success)" : "#f59e0b", fontWeight: "bold" }}>
                                                        {u.blocked ? "Blocked" : u.verified ? "Verified" : "Unverified"}
                                                    </span>
                                                </td>
                                                <td>
                                                    <div className="file-actions">
                                                        <button 
                                                            onClick={() => handleBlockToggle(u._id)}
                                                            disabled={actionLoading === u._id}
                                                            style={{ backgroundColor: u.blocked ? "var(--success)" : "var(--danger)" }}
                                                        >
                                                            {u.blocked ? "Unblock" : "Block"}
                                                        </button>
                                                        <button 
                                                            className="delete-button"
                                                            onClick={() => handleUserDelete(u._id)}
                                                            disabled={actionLoading === u._id}
                                                        >
                                                            Delete
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* 3. FILES TAB */}
                        {activeTab === "files" && (
                            <div className="files-table-container">
                                <table className="files-table">
                                    <thead>
                                        <tr>
                                            <th>Filename</th>
                                            <th>Mime Type</th>
                                            <th>Size</th>
                                            <th>Owner</th>
                                            <th>Created At</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {files.map(f => (
                                            <tr key={f._id}>
                                                <td><strong>{f.originalName}</strong></td>
                                                <td>{f.mimeType}</td>
                                                <td>{formatSize(f.size)}</td>
                                                <td>{f.owner ? `${f.owner.name} (${f.owner.email})` : "Unknown"}</td>
                                                <td>{new Date(f.createdAt).toLocaleString()}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* 4. LOGS TAB */}
                        {activeTab === "logs" && (
                            <div className="files-table-container">
                                <table className="files-table">
                                    <thead>
                                        <tr>
                                            <th>Timestamp</th>
                                            <th>User</th>
                                            <th>Action</th>
                                            <th>Status</th>
                                            <th>IP Address</th>
                                            <th>Device</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {logs.map(log => (
                                            <tr key={log._id}>
                                                <td>{new Date(log.createdAt).toLocaleString()}</td>
                                                <td>{log.user ? `${log.user.name} (${log.user.email})` : "Anonymous"}</td>
                                                <td>
                                                    <strong style={{ color: log.status === "FAILED" ? "red" : "var(--primary)" }}>
                                                        {log.action}
                                                    </strong>
                                                </td>
                                                <td style={{ color: log.status === "SUCCESS" ? "var(--success)" : "red", fontWeight: "bold" }}>
                                                    {log.status}
                                                </td>
                                                <td>{log.ip || "-"}</td>
                                                <td>{log.device || "-"}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </main>
        </div>
    );
}

export default AdminDashboard;
