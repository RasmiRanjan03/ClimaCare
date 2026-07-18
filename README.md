# 🌍 ClimaCare — Unified Climate Action & Urban Sustainability Platform

ClimaCare is a state-of-the-art, full-stack platform designed to combine environmental monitoring, geolocated waste management, community marketplace exchange, and AI-driven predictive insights to foster sustainable urban living. 

The application is structured as a multi-service architecture comprising:
1. **Frontend**: React (Vite) + TypeScript + Tailwind CSS with premium 3D assets and data visualizations.
2. **Backend**: Node.js + Express + MongoDB (Mongoose) handling core business logic, geolocation queries, and authentication.
3. **AI Model**: Python + FastAPI hosting machine learning models for carbon footprint projection, food waste classification, and hospital surge analysis.

---

## 🏗️ System Architecture

```mermaid
graph TD
    User([User Client]) -->|Interacts| FE[React Frontend]
    FE -->|API Calls / JSON| BE[Express Backend]
    FE -->|Data Queries| AI[FastAPI AI Service]
    BE -->|Read/Write| DB[(MongoDB Database)]
    BE -->|Image Uploads| CL[Cloudinary CDN]
    AI -->|Model Predictions| FE
```

### Directory Structure
```
ClimaCare/
├── Frontend/          # React + TypeScript client-side app (Vite)
├── Backend/           # Express server & MongoDB schemas
├── AIModel/           # Python machine learning API (FastAPI)
└── README.md          # Comprehensive documentation (this file)
```

---

## 🚀 Getting Started

### Prerequisites
Ensure you have the following installed:
- **Node.js** (v18 or higher)
- **Python** (v3.8 or higher)
- **MongoDB** (running locally or a MongoDB Atlas URI)

---

### 1. Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd Backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create your environment configuration file:
   ```bash
   cp .env.example .env
   ```
4. Fill in your credentials in `.env` (see the [Environment Variables](#environment-variables) section below).
5. Start the development server:
   ```bash
   npm run dev
   ```

---

### 2. Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd ../Frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up the local environment variables:
   ```bash
   cp .env.example .env
   ```
4. Start the Vite dev server:
   ```bash
   npm run dev
   ```

---

### 3. AI Model Service Setup

1. Navigate to the AI Model directory:
   ```bash
   cd ../AIModel
   ```
2. Create and activate a Python virtual environment:
   * **Linux/macOS**:
     ```bash
     python -m venv venv
     source venv/bin/activate
     ```
   * **Windows**:
     ```bash
     python -m venv venv
     venv\Scripts\activate
     ```
3. Install required Python packages:
   ```bash
   pip install -r requirements.txt
   ```
4. Run the FastAPI development server:
   ```bash
   python main.py
   ```

---

## ⚙️ Environment Variables

### Backend Configuration (`Backend/.env`)
Create a `.env` file in the `Backend/` directory with the following variables:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/climacare
JWT_SECRET=your_jwt_secret_key
JWT_EXPIRE=7d
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

### Frontend Configuration (`Frontend/.env`)
Create a `.env` file in the `Frontend/` directory with:
```env
VITE_API_URL=http://localhost:5000
VITE_AI_URL=http://localhost:8000
```

---

## 📱 API Endpoints

### 🔐 Authentication & Profile (`/api/auth` & `/api/users`)
- `POST /api/auth/signup` - Register a new user
- `POST /api/auth/login` - Authenticate a user and receive JWT
- `POST /api/auth/logout` - Invalidate session cookies
- `GET  /api/users/profile` - Retrieve authenticated user profile (Protected)
- `PATCH /api/users/profile` - Update user details (Protected)

### 🗑️ Dustbin Management (`/api/dustbins`)
- `GET  /api/dustbins` - List all registered dustbins
- `POST /api/dustbins/add` - Create a new dustbin reporting with image upload (Multer/Cloudinary)
- `POST /api/dustbins/get-bin` - Locate nearest dustbins relative to latitude/longitude

### 🛍️ Marketplace Exchange (`/api/products`)
- `GET   /api/products` - List all active items
- `POST  /api/products` - List a new recyclable item (Protected)
- `GET   /api/products/:id/contact` - Get seller contact coordinates (Protected)
- `PATCH /api/products/:id/buy` - Trigger product purchase & status change

### 🏥 Medical & Emergency Response (`/api/hospital`)
- `GET /api/hospital/all` - List all hospitals/shelters
- `GET /api/hospital/nearby` - Get nearby response nodes within specified radius

---

## 🤖 Machine Learning Capabilities

The Python service (`AIModel/`) provides endpoints that parse environmental and vehicle data to output predictions:
1. **Carbon Footprint Prediction**: Computes projected carbon footprint based on daily usage logs.
2. **Food Waste Classification**: Predicts waste optimization paths.
3. **Hospital Surge Index**: Analyzes local environmental variables to project medical resource load spikes.
4. **Vehicle Emissions analysis**: Estimates emission coefficients based on vehicle logs.

---

## 🤝 Contribution Guidelines
1. **Create Branches**: Use structured naming e.g., `feature/awesome-feature` or `bugfix/issue-description`.
2. **Code Linting**: Run `npm run lint` inside `Frontend` to verify zero errors before committing.
3. **Type Safety**: Avoid using `any` type casting unless absolutely required for wrapping un-typed external maps. Run `npx tsc --noEmit` to verify compiler integrity.
