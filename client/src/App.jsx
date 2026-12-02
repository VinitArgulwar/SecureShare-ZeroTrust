import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";
import { API_BASE_URL } from "./config";

const Landing = lazy(() => import("./pages/landing"));
const Login = lazy(() => import("./pages/login"));
const Register = lazy(() => import("./pages/register"));
const Dashboard = lazy(() => import("./pages/dashboard"));
const Files = lazy(() => import("./pages/files"));
const Shared = lazy(() => import("./pages/shared"));
const ForgotPassword = lazy(() => import("./pages/forgotPassword"));
const ResetPassword = lazy(() => import("./pages/resetPassword"));
const AdminDashboard = lazy(() => import("./pages/admin"));

// Route guards
function ProtectedRoute({ children }) {
    const token = localStorage.getItem("token");
    if (!token) {
        return <Navigate to="/" replace />;
    }
    return children;
}

function PublicRoute({ children }) {
    const token = localStorage.getItem("token");
    if (token) {
        return <Navigate to="/dashboard" replace />;
    }
    return children;
}

function AdminRoute({ children }) {
    const token = localStorage.getItem("token");
    const userStr = localStorage.getItem("user");
    const user = userStr ? JSON.parse(userStr) : null;
    
    if (!token || !user || user.role !== "admin") {
        return <Navigate to="/dashboard" replace />;
    }
    return children;
}

function App() {
    useEffect(() => {
        // Pre-warm the backend (helps reduce Render cold-start delay while user logs in)
        fetch(`${API_BASE_URL}/`).catch(() => {});
    }, []);

    return (
        <BrowserRouter>
            <Suspense fallback={<div style={{ display: "grid", placeItems: "center", minHeight: "100vh", color: "#94a3b8" }}>Loading...</div>}>
                <Routes>
                <Route path="/" element={
                    <PublicRoute>
                        <Landing />
                    </PublicRoute>
                } />
                
                <Route path="/login" element={
                    <PublicRoute>
                        <Login />
                    </PublicRoute>
                } />
                
                <Route path="/register" element={
                    <PublicRoute>
                        <Register />
                    </PublicRoute>
                } />

                <Route path="/forgot-password" element={
                    <PublicRoute>
                        <ForgotPassword />
                    </PublicRoute>
                } />

                <Route path="/reset-password" element={
                    <PublicRoute>
                        <ResetPassword />
                    </PublicRoute>
                } />

                <Route path="/dashboard" element={
                    <ProtectedRoute>
                        <Dashboard />
                    </ProtectedRoute>
                } />
                
                <Route path="/files" element={
                    <ProtectedRoute>
                        <Files />
                    </ProtectedRoute>
                } />
                
                <Route path="/shared" element={
                    <ProtectedRoute>
                        <Shared />
                    </ProtectedRoute>
                } />

                <Route path="/admin" element={
                    <ProtectedRoute>
                        <AdminRoute>
                            <AdminDashboard />
                        </AdminRoute>
                    </ProtectedRoute>
                } />

                {/* Catch-all fallback */}
                <Route path="*" element={<Navigate to="/dashboard" />} />
                </Routes>
            </Suspense>
        </BrowserRouter>
    );
}

export default App;