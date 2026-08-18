import { API_BASE_URL } from "../config";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

function Shared() {

    const [sharedFiles, setSharedFiles] = useState([]);
    const [sharedByMe, setSharedByMe] = useState([]);
    const [loading, setLoading] = useState(true);
    const [revokingId, setRevokingId] = useState(null);
    const [previewPermission, setPreviewPermission] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewContent, setPreviewContent] = useState("");
    const [previewError, setPreviewError] = useState("");

    const handlePreview = async (permission) => {
        try {
            setPreviewPermission(permission);
            setPreviewLoading(true);
            setPreviewError("");
            setPreviewContent("");
            if (previewUrl) {
                window.URL.revokeObjectURL(previewUrl);
                setPreviewUrl(null);
            }

            const token = localStorage.getItem("token");
            const file = permission.fileId;
            const mimeType = file?.mimeType || "";

            const isText = mimeType.startsWith("text/") || 
                           mimeType === "application/json" || 
                           mimeType === "application/javascript" ||
                           mimeType === "application/xml" ||
                           mimeType === "text/markdown";

            const response = await axios.get(
                `${API_BASE_URL}/api/share/${permission._id}/view`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    },
                    responseType: isText ? "text" : "blob"
                }
            );

            if (isText) {
                setPreviewContent(typeof response.data === "object" ? JSON.stringify(response.data, null, 2) : response.data);
            } else {
                const blob = new Blob([response.data], { type: mimeType });
                const url = window.URL.createObjectURL(blob);
                setPreviewUrl(url);
            }
        } catch (error) {
            console.error("PREVIEW FILE ERROR:", error);
            setPreviewError(
                error.response?.data?.message || "Failed to load preview for this file"
            );
        } finally {
            setPreviewLoading(false);
        }
    };

    const handleClosePreview = () => {
        if (previewUrl) {
            window.URL.revokeObjectURL(previewUrl);
        }
        setPreviewUrl(null);
        setPreviewPermission(null);
        setPreviewContent("");
        setPreviewError("");
        setPreviewLoading(false);
    };

    // ============================
    // FETCH SHARED FILES
    // ============================

    const fetchSharedFiles = async () => {
        try {
            const token = localStorage.getItem("token");
            const response = await axios.get(
                `${API_BASE_URL}/api/share`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );
            console.log("Shared files:", response.data);
            setSharedFiles(response.data);
        } catch (error) {
            console.error("GET SHARED FILES ERROR:", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchSharedByMe = async () => {
        try {
            const token = localStorage.getItem("token");
            if (!token) return;
            const response = await axios.get(
                `${API_BASE_URL}/api/share/shared-by-me`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );
            console.log("Shared by me files:", response.data);
            setSharedByMe(response.data);
        } catch (error) {
            console.error("GET SHARED BY ME ERROR:", error);
        }
    };

    const handleRevoke = async (permissionId) => {
        const confirmed = window.confirm("Are you sure you want to revoke access to this file?");
        if (!confirmed) return;

        try {
            setRevokingId(permissionId);
            const token = localStorage.getItem("token");
            if (!token) return;

            const response = await axios.delete(
                `${API_BASE_URL}/api/share/${permissionId}`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            console.log("Revoke response:", response.data);
            alert("File sharing permission revoked successfully!");
            setSharedByMe(prev => prev.filter(p => p._id !== permissionId));
        } catch (error) {
            console.error("REVOKE ERROR:", error);
            alert(error.response?.data?.message || "Could not revoke access");
        } finally {
            setRevokingId(null);
        }
    };

    const [user, setUser] = useState(null);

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

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
    };

    // ============================
    // LOAD WHEN PAGE OPENS
    // ============================

    useEffect(() => {
        fetchProfile();
        fetchSharedFiles();
        fetchSharedByMe();
    }, []);


    // ============================
    // DOWNLOAD
    // ============================

    const handleDownload = async (permission) => {

        try {

            const token = localStorage.getItem("token");

            const response = await axios.get(

                `${API_BASE_URL}/api/share/${permission._id}/download`,

                {
                    headers: {
                        Authorization:
                            `Bearer ${token}`
                    },

                    responseType: "blob"

                }

            );


            // Create temporary URL

            const url = window.URL.createObjectURL(
                new Blob([response.data])
            );


            // Create temporary link

            const link =
                document.createElement("a");

            link.href = url;

            link.setAttribute(
                "download",
                permission.fileId.originalName
            );


            document.body.appendChild(link);

            link.click();


            // Cleanup

            link.remove();

            window.URL.revokeObjectURL(url);


            // Refresh download count

            fetchSharedFiles();


        } catch (error) {

            console.error(
                "DOWNLOAD SHARED FILE ERROR:",
                error
            );


            // Try to read backend error

            if (
                error.response &&
                error.response.data
            ) {

                try {

                    const text =
                        await error.response.data.text();

                    const data =
                        JSON.parse(text);

                    alert(data.message);

                } catch {

                    alert(
                        "File download failed"
                    );

                }

            } else {

                alert(
                    "File download failed"
                );

            }

        }

    };


    return (

        <div className="files-page">

            {/* ============================
                NAVBAR
            ============================ */}

            <nav className="dashboard-navbar">

                <h1>
                    SecureShare
                </h1>

                <div className="nav-links">

                    <Link to="/dashboard">
                        Dashboard
                    </Link>

                    <Link to="/files">
                        My Files
                    </Link>

                    <Link to="/shared">
                        Shared
                    </Link>

                    {user?.role === "admin" && (
                        <Link to="/admin">
                            Admin Panel
                        </Link>
                    )}

                    <Link to="/login" onClick={handleLogout}>
                        Logout
                    </Link>

                </div>

            </nav>


            {/* ============================
                MAIN
            ============================ */}

            <main className="files-content">

                <div className="files-header">

                    <div>

                        <h2>
                            Shared With Me
                        </h2>

                        <p>
                            Files that other users
                            have shared with you.
                        </p>

                    </div>

                </div>


                {/* ============================
                    LOADING
                ============================ */}

                {loading ? (

                    <p>
                        Loading shared files...
                    </p>

                ) : sharedFiles.length === 0 ? (

                    <div className="empty-state">

                        <h3>
                            No shared files
                        </h3>

                        <p>
                            Nobody has shared a file
                            with you yet.
                        </p>

                    </div>

                ) : (

                    <div className="files-table-container">

                        <table className="files-table">

                            <thead>

                                <tr>

                                    <th>
                                        File
                                    </th>

                                    <th>
                                        Size
                                    </th>

                                    <th>
                                        Permission
                                    </th>

                                    <th>
                                        Expires
                                    </th>

                                    <th>
                                        Downloads
                                    </th>

                                    <th>
                                        Action
                                    </th>

                                </tr>

                            </thead>


                            <tbody>

                                {sharedFiles.map(
                                    (permission) => {

                                        const file =
                                            permission.fileId;

                                        return (

                                            <tr
                                                key={
                                                    permission._id
                                                }
                                            >

                                                {/* FILE NAME */}

                                                <td>

                                                    <strong>
                                                        {
                                                            file?.originalName ||
                                                            "Unknown file"
                                                        }
                                                    </strong>

                                                </td>


                                                {/* SIZE */}

                                                <td>

                                                    {
                                                        file?.size
                                                            ? (
                                                                file.size /
                                                                1024 /
                                                                1024
                                                            ).toFixed(2)
                                                            : "0.00"
                                                    }

                                                    {" MB"}

                                                </td>


                                                {/* PERMISSION */}

                                                <td>

                                                    {
                                                        permission.permission
                                                    }

                                                </td>


                                                {/* EXPIRY */}

                                                <td>

                                                    {
                                                        new Date(
                                                            permission.expiry
                                                        ).toLocaleString()
                                                    }

                                                </td>


                                                {/* DOWNLOAD COUNT */}

                                                <td>

                                                    {
                                                        permission.downloads
                                                    }

                                                    {" / "}

                                                    {
                                                        permission.downloadLimit ||
                                                        "∞"
                                                    }

                                                </td>


                                                {/* ACTION */}

                                                <td>

                                                    <div className="shared-actions">

                                                        <button
                                                            onClick={() =>
                                                                handlePreview(
                                                                    permission
                                                                )
                                                            }
                                                        >
                                                            Preview
                                                        </button>

                                                        {permission.permission ===
                                                            "DOWNLOAD" && (

                                                            <button
                                                                onClick={() =>
                                                                    handleDownload(
                                                                        permission
                                                                    )
                                                                }
                                                            >
                                                                Download
                                                            </button>

                                                        )}

                                                    </div>

                                                </td>

                                            </tr>

                                        );

                                    }
                                )}

                            </tbody>

                        </table>

                    </div>

                )}

                <div className="files-header" style={{ marginTop: "40px" }}>
                    <div>
                        <h2>Shared By Me</h2>
                        <p>Files that you have shared with other users.</p>
                    </div>
                </div>

                {sharedByMe.length === 0 ? (
                    <div className="empty-state" style={{ textAlign: "center", padding: "40px 10px" }}>
                        <h3>No files shared yet</h3>
                        <p>You haven't shared any files with other users.</p>
                    </div>
                ) : (
                    <div className="files-table-container">
                        <table className="files-table">
                            <thead>
                                <tr>
                                    <th>File</th>
                                    <th>Shared With</th>
                                    <th>Permission</th>
                                    <th>Expires</th>
                                    <th>Downloads</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sharedByMe.map((permission) => {
                                    const file = permission.fileId;
                                    const recipient = permission.sharedWith;
                                    return (
                                        <tr key={permission._id}>
                                            <td>
                                                <strong>{file?.originalName || "Deleted file"}</strong>
                                            </td>
                                            <td>
                                                {recipient ? `${recipient.name} (${recipient.email})` : "Unknown user"}
                                            </td>
                                            <td>{permission.permission}</td>
                                            <td>{new Date(permission.expiry).toLocaleString()}</td>
                                            <td>{permission.downloads} / {permission.downloadLimit || "∞"}</td>
                                            <td>
                                                <div className="shared-actions">
                                                    <button
                                                        className="remove-button"
                                                        onClick={() => handleRevoke(permission._id)}
                                                        disabled={revokingId === permission._id}
                                                    >
                                                        {revokingId === permission._id ? "Revoking..." : "Revoke"}
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

            </main>

            {previewPermission && (
                <div 
                    className="preview-modal-overlay"
                    onContextMenu={(e) => e.preventDefault()}
                    onCopy={(e) => e.preventDefault()}
                    onCut={(e) => e.preventDefault()}
                    onDragStart={(e) => e.preventDefault()}
                >
                    <div className="preview-modal">
                        <div className="preview-modal-header">
                            <h3>Preview File</h3>
                            <button onClick={handleClosePreview} className="close-preview-button">&times;</button>
                        </div>
                        <div className="preview-modal-body">
                            <p className="preview-filename">{previewPermission.fileId?.originalName}</p>
                            
                            {previewLoading && <div className="preview-status">Loading preview...</div>}
                            
                            {previewError && <div className="preview-status error">{previewError}</div>}
                            
                            {!previewLoading && !previewError && (
                                <div className="preview-content-container">
                                    {/* RENDER BY TYPE */}
                                    {(() => {
                                        const mimeType = previewPermission.fileId?.mimeType || "";
                                        
                                        if (mimeType.startsWith("image/")) {
                                            return <img src={previewUrl} alt="Preview" className="preview-image" />;
                                        }
                                        
                                        if (mimeType.startsWith("video/")) {
                                            return <video src={previewUrl} controls controlsList="nodownload" className="preview-video" />;
                                        }
                                        
                                        if (mimeType.startsWith("audio/")) {
                                            return <audio src={previewUrl} controls controlsList="nodownload" className="preview-audio" />;
                                        }
                                        
                                        if (mimeType === "application/pdf") {
                                            return <iframe src={`${previewUrl}#toolbar=0`} title="PDF Preview" className="preview-pdf" />;
                                        }
                                        
                                        const isText = mimeType.startsWith("text/") || 
                                                       mimeType === "application/json" || 
                                                       mimeType === "application/javascript" ||
                                                       mimeType === "application/xml" ||
                                                       mimeType === "text/markdown";
                                        
                                        if (isText) {
                                            return (
                                                <pre className="preview-text">
                                                    <code>{previewContent}</code>
                                                </pre>
                                            );
                                        }
                                        
                                        return (
                                            <div className="preview-unsupported">
                                                <p>Preview is not supported for this file type ({mimeType}).</p>
                                            </div>
                                        );
                                    })()}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

        </div>

    );

}



export default Shared;