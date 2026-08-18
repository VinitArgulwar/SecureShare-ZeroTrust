let rawUrl = import.meta.env.VITE_API_URL || (window.location.hostname.includes("onrender.com") ? "https://secureshare-zcir.onrender.com" : "http://localhost:8080");

rawUrl = rawUrl.trim();
const match = rawUrl.match(/https?:\/\/[^\s]+/);
if (match) {
    rawUrl = match[0];
}

export const API_BASE_URL = rawUrl;
