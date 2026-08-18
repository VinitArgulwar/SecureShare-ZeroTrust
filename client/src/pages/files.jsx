import { API_BASE_URL } from "../config";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

function Files() {
    const [selectedFile, setSelectedFile] = useState(null);
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [deletingId, setDeletingId] = useState(null);
    const [users, setUsers] = useState([]);
    const [user, setUser] = useState(null); // Active user profile
    const [showShareModal, setShowShareModal] = useState(false);
    const [shareUser, setShareUser] = useState("");
    const [sharePermission, setSharePermission] = useState("DOWNLOAD");
    const [shareExpiry, setShareExpiry] = useState("24");
    const [downloadLimit, setDownloadLimit] = useState(5);

    // Search, Filter, and Pagination States
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("");
    const [page, setPage] = useState(1);
    const [limit] = useState(10);
    const [pagination, setPagination] = useState({ totalFiles: 0, totalPages: 1, currentPage: 1 });

    // =========================
    // FETCH DATA
    // =========================
    const fetchProfile = async () => {
        try {
            const token = localStorage.getItem("token");
            if (!token) return;
            const res = await axios.get(`${API_BASE_URL}/api/profile`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setUser(res.data);
        } catch (err) {
            console.error("Error loading user profile:", err);
        }
    };

    const fetchUsers = async () => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get(`${API_BASE_URL}/api/users`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            setUsers(response.data);
        } catch (error) {
            console.error("Error fetching users:", error);
        }
    };

    const fetchFiles = async () => {
        try {
            setLoading(true);
            const token = localStorage.getItem("token");

            if (!token) {
                console.error("No JWT token found");
                return;
            }

            const response = await axios.get(`${API_BASE_URL}/api/files`, {
                headers: {
                    Authorization: `Bearer ${token}`
                },
                params: {
                    search,
                    filter,
                    page,
                    limit
                }
            });

            console.log("Files received:", response.data);

            if (response.data && response.data.files) {
                setFiles(response.data.files);
                setPagination(response.data.pagination);
            } else {
                // In case unpaginated list is returned
                setFiles(response.data);
                setPagination({ totalFiles: response.data.length, totalPages: 1, currentPage: 1 });
            }

        } catch (error) {
            console.error("Error fetching files:", error);
            if (error.response?.status === 401) {
                alert("Session expired. Please login again.");
            }
        } finally {
            setLoading(false);
        }
    };

    // =========================
    // LIFECYCLE HOOKS
    // =========================
    useEffect(() => {
        fetchProfile();
        fetchUsers();
    }, []);

    useEffect(() => {
        fetchFiles();
    }, [search, filter, page]);

    // =========================
    // SHARE FILE
    // =========================
    const handleShare = async () => {
        if (!shareUser) {
            alert("Please select a user");
            return;
        }

        try {
            const token = localStorage.getItem("token");
            const expiryDate = new Date();
            expiryDate.setHours(
                expiryDate.getHours() + Number(shareExpiry)
            );

            const response = await axios.post(
                `${API_BASE_URL}/api/share`,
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

        } catch (error) {
            console.error("SHARE ERROR:", error);
            alert(
                error.response?.data?.message || "Could not share file"
            );
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedFile(file);
        }
    };

    // =========================
    // UPLOAD FILE
    // =========================
    const handleUpload = async () => {
        if (!selectedFile) {
            alert("Please select a file first");
            return;
        }

        try {
            setUploading(true);
            const token = localStorage.getItem("token");

            if (!token) {
                alert("Please login first");
                return;
            }

            const formData = new FormData();
            formData.append("file", selectedFile);

            const response = await axios.post(
                `${API_BASE_URL}/api/files/upload`,
                formData,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            console.log("Upload response:", response.data);
            alert("File uploaded and encrypted successfully!");
            setSelectedFile(null);
            
            // Trigger refresh
            fetchFiles();

        } catch (error) {
            console.error("Upload error:", error);
            alert(
                error.response?.data?.message || "File upload failed"
            );
        } finally {
            setUploading(false);
        }
    };

    // =========================
    // DELETE FILE
    // =========================
    const handleDelete = async (fileId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this file?"
        );

        if (!confirmed) {
            return;
        }

        try {
            setDeletingId(fileId);
            const token = localStorage.getItem("token");

            if (!token) {
                alert("Please login first");
                return;
            }

            await axios.delete(
                `${API_BASE_URL}/api/files/${fileId}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            // Trigger list refresh
            fetchFiles();
            alert("File deleted successfully!");

        } catch (error) {
            console.error("Delete error:", error);
            alert(
                error.response?.data?.message || "File deletion failed"
            );
        } finally {
            setDeletingId(null);
        }
    };

    // =========================
    // DOWNLOAD FILE
    // =========================
    const handleDownload = async (file) => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get(
                `${API_BASE_URL}/api/files/${file._id}/download`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    },
                    responseType: "blob"
                }
            );

            // Create downloadable blob
            const blob = new Blob([response.data], {
                type: file.mimeType
            });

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

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
    };

    const formatFileSize = (bytes) => {
        if (!bytes) {
            return "0 KB";
        }
        if (bytes < 1024 * 1024) {
            return ((bytes / 1024).toFixed(2) + " KB");
        }
        return ((bytes / 1024 / 1024).toFixed(2) + " MB");
    };

    return (
        <div className="files-page">
            {/* =========================
                NAVBAR
            ========================= */}
            <nav className="dashboard-navbar">
                <h1>SecureShare</h1>
                <div className="nav-links">
                    <Link to="/dashboard">Dashboard</Link>
                    <Link to="/files" className="active">My Files</Link>
                    <Link to="/shared">Shared</Link>
                    {user?.role === "admin" && <Link to="/admin">Admin Panel</Link>}
                    <Link to="/login" onClick={handleLogout}>Logout</Link>
                </div>
            </nav>

            {/* =========================
                MAIN CONTENT
            ========================= */}
            <main className="files-content">
                {/* =========================
                    HEADER
                ========================= */}
                <div className="files-header">
                    <div>
                        <h2>My Files</h2>
                        <p>Manage your securely stored and encrypted files.</p>
                    </div>

                    <label className="upload-button" style={{ cursor: "pointer" }}>
                        + Select File
                        <input
                            type="file"
                            onChange={handleFileChange}
                            hidden
                        />
                    </label>
                </div>

                {/* =========================
                    SELECTED FILE INFO
                ========================= */}
                {selectedFile && (
                    <div className="selected-file">
                        <div>
                            <strong>{selectedFile.name}</strong>
                            <p>{formatFileSize(selectedFile.size)}</p>
                        </div>

                        <button
                            className="upload-button"
                            onClick={handleUpload}
                            disabled={uploading}
                        >
                            {uploading ? "Uploading..." : "Upload"}
                        </button>
                    </div>
                )}

                {/* =========================
                    SEARCH & FILTER CONTROLS
                ========================= */}
                <div style={{ display: "flex", gap: "15px", marginBottom: "20px", flexWrap: "wrap", marginTop: "20px" }}>
                    <input
                        type="text"
                        placeholder="Search files by name..."
                        value={search}
                        onChange={(e) => {
                            setSearch(e.target.value);
                            setPage(1);
                        }}
                        style={{
                            flex: 1,
                            minWidth: "200px",
                            height: "42px",
                            padding: "0 12px",
                            backgroundColor: "var(--bg-card)",
                            border: "1px solid var(--border)",
                            borderRadius: "6px",
                            color: "var(--text-main)"
                        }}
                    />

                    <select
                        value={filter}
                        onChange={(e) => {
                            setFilter(e.target.value);
                            setPage(1);
                        }}
                        style={{
                            height: "42px",
                            padding: "0 12px",
                            backgroundColor: "var(--bg-card)",
                            border: "1px solid var(--border)",
                            borderRadius: "6px",
                            color: "var(--text-main)",
                            cursor: "pointer",
                            minWidth: "160px"
                        }}
                    >
                        <option value="">All File Types</option>
                        <option value="PDF">PDF Documents</option>
                        <option value="Images">Images</option>
                        <option value="Videos">Videos</option>
                        <option value="Documents">Other Documents</option>
                    </select>
                </div>

                {/* =========================
                    FILE TABLE
                ========================= */}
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
                            {loading ? (
                                <tr>
                                    <td colSpan="4" style={{ textAlign: "center" }}>
                                        Loading files...
                                    </td>
                                </tr>
                            ) : files.length === 0 ? (
                                <tr>
                                    <td colSpan="4" style={{ textAlign: "center" }}>
                                        No files found matching criteria.
                                    </td>
                                </tr>
                            ) : (
                                files.map((file) => (
                                    <tr key={file._id}>
                                        <td>
                                            <strong>{file.originalName}</strong>
                                        </td>
                                        <td>{formatFileSize(file.size)}</td>
                                        <td>{new Date(file.createdAt).toLocaleString()}</td>
                                        <td>
                                            <div className="file-actions">
                                                <button onClick={() => handleDownload(file)}>
                                                    Download
                                                </button>

                                                <button onClick={() => setShowShareModal(file)}>
                                                    Share
                                                </button>

                                                <button
                                                    className="delete-button"
                                                    onClick={() => handleDelete(file._id)}
                                                    disabled={deletingId === file._id}
                                                >
                                                    {deletingId === file._id ? "Deleting..." : "Delete"}
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* =========================
                    PAGINATION CONTROLS
                ========================= */}
                {!loading && pagination.totalPages > 1 && (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "20px", padding: "10px 0" }}>
                        <span style={{ color: "var(--text-muted)", fontSize: "14px" }}>
                            Page {pagination.currentPage} of {pagination.totalPages} ({pagination.totalFiles} files total)
                        </span>

                        <div style={{ display: "flex", gap: "10px" }}>
                            <button
                                onClick={() => setPage(prev => Math.max(prev - 1, 1))}
                                disabled={page === 1}
                                style={{
                                    padding: "8px 16px",
                                    backgroundColor: page === 1 ? "#334155" : "var(--primary)",
                                    color: "white",
                                    border: "none",
                                    borderRadius: "6px",
                                    cursor: page === 1 ? "not-allowed" : "pointer"
                                }}
                            >
                                Previous
                            </button>
                            <button
                                onClick={() => setPage(prev => Math.min(prev + 1, pagination.totalPages))}
                                disabled={page === pagination.totalPages}
                                style={{
                                    padding: "8px 16px",
                                    backgroundColor: page === pagination.totalPages ? "#334155" : "var(--primary)",
                                    color: "white",
                                    border: "none",
                                    borderRadius: "6px",
                                    cursor: page === pagination.totalPages ? "not-allowed" : "pointer"
                                }}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </main>

            {/* =========================
                SHARE MODAL
            ========================= */}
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
                            {users.map((user) => (
                                <option key={user._id} value={user._id}>
                                    {user.name} ({user.email})
                                </option>
                            ))}
                        </select>

                        <label>Permission</label>
                        <select
                            value={sharePermission}
                            onChange={(e) => setSharePermission(e.target.value)}
                        >
                            <option value="DOWNLOAD">Download</option>
                            <option value="VIEW">View Only</option>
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
                            <button onClick={() => setShowShareModal(false)}>
                                Cancel
                            </button>
                            <button onClick={handleShare}>
                                Share
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default Files;