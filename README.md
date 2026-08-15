# 🔐 SecureShare — Zero Trust File Sharing Platform

A full-stack secure file-sharing platform built with **React, Node.js, Express, MongoDB, and Cloudinary**.

SecureShare focuses on **authentication, authorization, secure file storage, controlled file sharing, and API security**.

🌐 **Live Demo:** https://secureshare1-dzm0.onrender.com/login

---

## ✨ Features

* 🔐 JWT-based user authentication
* 👤 Protected user routes
* 🛡️ Authorization and resource-level access control
* 📤 Secure file upload
* ☁️ Cloudinary cloud storage
* 🔗 File sharing
* ⏳ File expiry
* 🔢 Download limits
* 📧 Email functionality using Nodemailer
* 🚦 Rate limiting for sensitive APIs
* 🛡️ Helmet for secure HTTP headers
* 🌐 CORS protection
* ✅ Zod input validation
* 📊 User dashboard
* 🚀 Deployed using Render

---

## 🛠️ Tech Stack

### Frontend

* React.js
* JavaScript
* HTML5
* CSS3
* Axios

### Backend

* Node.js
* Express.js
* REST APIs
* JWT
* Middleware

### Database & Storage

* MongoDB
* MongoDB Atlas
* Cloudinary

### Security & Services

* JWT Authentication
* Helmet
* Express Rate Limit
* CORS
* Zod
* Nodemailer

### Tools & Deployment

* Git
* GitHub
* Postman
* Render

---

## 🔐 Security

Security is a core part of SecureShare.

### Authentication

JWT is used to authenticate users and protect private API routes.

```text
Login
  ↓
Credential Verification
  ↓
JWT Generated
  ↓
Authenticated Requests
  ↓
Protected API
```

### Authorization

The backend verifies whether the authenticated user has permission to access a requested resource.

This prevents unauthorized users from accessing another user's files.

### API Protection

Sensitive endpoints are protected using:

* Rate limiting
* Helmet
* CORS
* Zod validation
* Authentication middleware

---

## 🏗️ Architecture

```text
                 React Frontend
                       │
                       │ REST API
                       ▼
                Node.js + Express
                  /           \
                 /             \
                ▼               ▼
           MongoDB          Cloudinary
             Atlas          File Storage
                │
                ▼
            Nodemailer
               Email
```

---

## 📂 Project Structure

```text
SecureShare/
│
├── client/
│   ├── src/
│   └── package.json
│
├── server/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── config/
│   ├── server.js
│   └── package.json
│
├── .gitignore
├── .env.example
└── README.md
```

---

## 🚀 Run Locally

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/SecureShare.git
cd SecureShare
```

### 2. Install backend dependencies

```bash
cd server
npm install
```

### 3. Install frontend dependencies

```bash
cd ../client
npm install
```

### 4. Configure environment variables

Create a `.env` file in the backend:

```env
MONGO_URI=
JWT_SECRET=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

EMAIL_USER=
EMAIL_PASS=

FRONTEND_URL=
```

### 5. Start the backend

```bash
cd server
npm start
```

### 6. Start the frontend

```bash
cd client
npm run dev
```

---

## 🌐 Live Demo

**SecureShare:**
https://secureshare1-dzm0.onrender.com/login

---

## 💡 Skills Demonstrated

This project demonstrates practical experience in:

* Full-Stack Development
* React.js
* Node.js & Express.js
* REST API Development
* MongoDB
* JWT Authentication
* Authorization
* Cloudinary Integration
* Email Services
* API Security
* Input Validation
* Rate Limiting
* CORS
* Secure HTTP Headers
* Git & GitHub
* Cloud Deployment
* API Testing with Postman

---

## 🚀 Future Improvements

* End-to-end file encryption
* Password-protected share links
* File activity/audit logs
* Refresh-token authentication
* Virus/malware scanning
* Redis-based rate limiting
* Docker deployment

---

## 👨‍💻 Author

### Vinit Argulwar

**Computer Science Engineering Student**

Interested in:

**Software Development • Backend Engineering • System Design • Cloud • Cybersecurity**

---

⭐ If you found this project interesting, consider giving it a star!
