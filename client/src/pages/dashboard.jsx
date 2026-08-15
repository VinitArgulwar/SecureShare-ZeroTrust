import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";

function formatTimeAgo(dateString) {
    const now = new Date();
    const date = new Date(dateString);
    const seconds = Math.floor((now - date) / 1000);
    
    if (seconds < 60) return "just now";
    
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} min ago`;
    
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
    
    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? "s" : ""} ago`;
}

function Dashboard() {

    const [user, setUser] = useState(null);
    const [activities, setActivities] = useState([]);
    const [files, setFiles] = useState([]);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);

    // Share modal states
    const [showShareModal, setShowShareModal] = useState(false);
    const [shareUser, setShareUser] = useState("");
    const [sharePermission, setSharePermission] = useState("DOWNLOAD");
    const [shareExpiry, setShareExpiry] = useState("24");
    const [downloadLimit, setDownloadLimit] = useState(5);

    const token = localStorage.getItem("token");

    const fetchFiles = async () => {
        try {
            const token = localStorage.getItem("token");
            if (!token) return;
            const response = await axios.get("http://localhost:8080/api/files", {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            setFiles(Array.isArray(response.data) ? response.data : response.data.files || []);
        } catch (error) {
            console.error("Error fetching files:", error);
        }
    };

    useEffect(() => {
        if (!token) {
            setLoading(false);
            return;
        }

        // Fetch profile, activities, files and users concurrently
        const fetchProfile = axios.get("http://localhost:8080/api/profile", {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const fetchActivities = axios.get("http://localhost:8080/api/activity", {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const fetchFilesList = axios.get("http://localhost:8080/api/files", {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const fetchUsersList = axios.get("http://localhost:8080/api/users", {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        Promise.all([fetchProfile, fetchActivities, fetchFilesList, fetchUsersList])
            .then(([profileRes, activitiesRes, filesRes, usersRes]) => {
                setUser(profileRes.data);
                setActivities(activitiesRes.data);
                setFiles(Array.isArray(filesRes.data) ? filesRes.data : filesRes.data.files || []);
                setUsers(usersRes.data);
                setLoading(false);
            })
            .catch((error) => {
                console.error("Dashboard fetch error:", error);
                setLoading(false);
            });

    }, [token]);

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
    };

    const formatFileSize = (bytes) => {
        if (!bytes) {
            return "0 KB";
        }
        if (bytes < 1024 * 1024) {
            return (
                (bytes / 1024).toFixed(2)
                + " KB"
            );
        }
        return (
            (bytes / 1024 / 1024).toFixed(2)
            + " MB"
        );
    };

    const handleDownload = async (file) => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get(
                `http://localhost:8080/api/files/${file._id}/download`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    },
                    responseType: "blob"
                }
            );

            // Create downloadable blob
            const blob = new Blob(
                [response.data],
                {
                    type: file.mimeType
                }
            );

            // Create temporary URL
            const url = window.URL.createObjectURL(blob);

            // Create download link
            const link = document.createElement("a");
            link.href = url;
            link.download = file.originalName;
            document.body.appendChild(link);
            link.click();

            // Cleanup
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);

        } catch (error) {
            console.error("DOWNLOAD ERROR:", error);
            let errorMessage = "File download failed";

            if (error.response?.data instanceof Blob && error.response.data.type === "application/json") {
                try {
                    const text = await error.response.data.text();
                    const errData = JSON.parse(text);
                    errorMessage = errData.message || errorMessage;
                } catch (e) {
                    console.error("Failed to parse error blob:", e);
                }
            } else if (error.response?.data?.message) {
                errorMessage = error.response.data.message;
            }
            alert(errorMessage);
        }
    };

    const handleShare = async () => {
        if (!shareUser) {
            alert("Please select a user");
            return;
        }

        try {
            const token = localStorage.getItem("token");
            const expiryDate = new Date();
            expiryDate.setHours(
                expiryDate.getHours() +
                Number(shareExpiry)
            );

            const response = await axios.post(
                "http://localhost:8080/api/share",
                {
                    fileId: showShareModal._id,
                    sharedWith: shareUser,
                    permission: sharePermission,
                    expiry: expiryDate.toISOString(),
                    downloadLimit: Number(downloadLimit)
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            console.log("Share response:", response.data);
            alert("File shared successfully!");
            setShowShareModal(false);
            setShareUser("");
            setSharePermission("DOWNLOAD");
            setShareExpiry("24");
            setDownloadLimit(5);

            // Refresh files to update shared status/count
            fetchFiles();

        } catch (error) {
            console.error("SHARE ERROR:", error);
            alert(
                error.response?.data?.message ||
                "Could not share file"
            );
        }
    };

    if (loading) {
        return <h2>Loading...</h2>;
    }

    const totalStorageBytes = files.reduce((sum, f) => sum + f.size, 0);
    const sharedFilesCount = files.filter(f => f.isShared).length;
    const recentFiles = files.slice(0, 5);

    return (
        <div className="dashboard">

            {/* Navbar */}
            <nav className="dashboard-navbar">

                <h1>SecureShare</h1>

                <div className="nav-links">
                    <Link to="/dashboard">Dashboard</Link>
                    <Link to="/files">My Files</Link>
                    <Link to="/shared">Shared</Link>
                    {user?.role === "admin" && <Link to="/admin">Admin Panel</Link>}
                    <Link to="/login" onClick={handleLogout}>Logout</Link>
                </div>

            </nav>

            {/* Main content */}
            <main className="dashboard-content">

                <div className="dashboard-header">

                    <div>

                        <h2>
                            Welcome back, {user?.name} 👋
                        </h2>

                        <p>
                            {user?.email}
                        </p>

                        <p>
                            Manage and securely share your files.
                        </p>

                    </div>

                    <Link
                        to="/files"
                        className="upload-button"
                    >
                        + Upload File
                    </Link>

                </div>


                {/* Stats */}
                <div className="stats">

                    <div className="stat-card">
                        <h3>Total Files</h3>
                        <p>{files.length}</p>
                    </div>

                    <div className="stat-card">
                        <h3>Shared Files</h3>
                        <p>{sharedFilesCount}</p>
                    </div>

                    <div className="stat-card">
                        <h3>Storage Used</h3>
                        <p>{formatFileSize(totalStorageBytes)}</p>
                    </div>

                </div>


                {/* Dashboard Grid for Files & Activities */}
                <div className="dashboard-grid">

                    {/* Recent files */}
                    <section className="files-section">

                        <div className="section-header">

                            <h2>Recent Files</h2>

                            <Link to="/files">
                                View all
                            </Link>

                        </div>

                        <div className="files-table-container">

                            <table className="files-table">

                                <thead>
                                    <tr>
                                        <th>Name</th>
                                        <th>Size</th>
                                        <th>Uploaded</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>

                                <tbody>

                                    {recentFiles.length === 0 ? (
                                        <tr>
                                            <td colSpan="4" style={{ textAlign: "center", padding: "20px 0" }}>
                                                No recent files uploaded.
                                            </td>
                                        </tr>
                                    ) : (
                                        recentFiles.map((file) => (
                                            <tr key={file._id}>
                                                <td>
                                                    <strong>{file.originalName}</strong>
                                                </td>

                                                <td>{formatFileSize(file.size)}</td>

                                                <td>{formatTimeAgo(file.createdAt)}</td>

                                                <td>
                                                    <div className="file-actions">
                                                        <button onClick={() => handleDownload(file)}>Download</button>
                                                        <button onClick={() => setShowShareModal(file)}>Share</button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}

                                </tbody>

                            </table>

                        </div>

                    </section>

                    {/* Recent Activity */}
                    <section className="activity-section">

                        <div className="section-header">
                            <h2>Recent Activity</h2>
                        </div>

                        <div className="activity-list">
                            {activities.length === 0 ? (
                                <p className="empty-activity">No recent activity</p>
                            ) : (
                                activities.map((activity) => (
                                    <div key={activity._id} className="activity-item">
                                        <span className={`activity-icon ${activity.status === "SUCCESS" ? "success" : "failed"}`}>
                                            {activity.status === "SUCCESS" ? "✓" : "✗"}
                                        </span>

                                        <div className="activity-info">
                                            <span className="activity-action">{activity.action}</span>
                                            <span className="activity-detail">
                                                {activity.action === "LOGIN" || activity.action === "FAILED_LOGIN"
                                                    ? "Account"
                                                    : (activity.fileName || (activity.file ? activity.file.originalName : "Deleted File"))}
                                            </span>
                                        </div>

                                        <span className="activity-time">
                                            {formatTimeAgo(activity.createdAt)}
                                        </span>
                                    </div>
                                ))
                            )}
                        </div>

                    </section>

                </div>

            </main>

            {showShareModal && (
                <div className="share-modal-overlay">
                    <div className="share-modal">
                        <h2>Share File</h2>
                        <p>{showShareModal.originalName}</p>

                        <label>Share with</label>
                        <select
                            value={shareUser}
                            onChange={(e) => setShareUser(e.target.value)}
                        >
                            <option value="">Select user</option>
                            {users.map((u) => (
                                <option key={u._id} value={u._id}>
                                    {u.name} ({u.email})
                                </option>
                            ))}
                        </select>

                        <label>Permission</label>
                        <select
                            value={sharePermission}
                            onChange={(e) => setSharePermission(e.target.value)}
                        >
                            <option value="DOWNLOAD">Download</option>
                            <option value="VIEW">View</option>
                        </select>

                        <label>Expiry</label>
                        <select
                            value={shareExpiry}
                            onChange={(e) => setShareExpiry(e.target.value)}
                        >
                            <option value="1">1 hour</option>
                            <option value="6">6 hours</option>
                            <option value="24">24 hours</option>
                            <option value="72">3 days</option>
                        </select>

                        <label>Download limit</label>
                        <input
                            type="number"
                            min="1"
                            value={downloadLimit}
                            onChange={(e) => setDownloadLimit(e.target.value)}
                        />

                        <div className="share-modal-buttons">
                            <button onClick={() => setShowShareModal(false)}>Cancel</button>
                            <button onClick={handleShare}>Share</button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}

export default Dashboard;