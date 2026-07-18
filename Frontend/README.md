# 🖥️ ClimaCare Frontend Client

This directory contains the Frontend user interface for the ClimaCare application. It is built as a single-page application using React, TypeScript, Vite, and styled with Tailwind CSS and shadcn/ui.

---

## 🚀 Quick Start (Frontend Only)

Before launching the frontend, ensure you have the [Backend and AI services](file:///d:/ClimaCare/README.md) configured and running.

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Environment Configuration**:
   Create a `.env` file in this directory:
   ```env
   VITE_API_URL=http://localhost:5000
   VITE_AI_URL=http://localhost:8000
   ```

3. **Run Dev Server**:
   ```bash
   npm run dev
   ```

4. **Production Build**:
   ```bash
   npm run build
   ```

---

## 🛠️ Code Standards & Linting

We maintain a strict zero-warning, zero-error standard for typescript and lint checks.

- **Check Types**:
  ```bash
  npx tsc --noEmit
  ```
- **Run Lint Checks**:
  ```bash
  npm run lint
  ```

---

For full-stack documentation (architecture, Backend endpoints, AI Model deployment, etc.), please refer to the **[Main Project README](file:///d:/ClimaCare/README.md)** at the root of the workspace.
