<div align="center">

# 🍽️ EasyMeals

**A campus cafeteria ordering & management platform for students, faculty, and admins.**

Browse the menu, place and track orders, reserve tables, run faculty bulk orders,
handle payments, and manage everything from an admin dashboard — a full-stack web
app built with React + TypeScript on the front end and Express + MongoDB on the back.

[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com)
[![MongoDB](https://img.shields.io/badge/MongoDB-4ea94b?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com)
[![JWT](https://img.shields.io/badge/JWT-000000?style=for-the-badge&logo=jsonwebtokens&logoColor=white)](https://jwt.io)
[![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com)

</div>

---

## 🎥 Demo

<!-- Add a live deployment link or a screen recording / screenshots here. -->
_A live demo / screenshots will be added here soon._

---

## ✨ Features

![Role-Based](https://img.shields.io/badge/Role--Based_Dashboards-4C78A8?style=flat-square) &nbsp; Separate experiences for **Students**, **Faculty**, and **Admins**.

![Online Ordering](https://img.shields.io/badge/Online_Ordering-0F9D58?style=flat-square) &nbsp; Browse the menu, place orders, and track their status.

![Payments](https://img.shields.io/badge/Payments-EE4C2C?style=flat-square) &nbsp; Integrated **SSLCommerz** payment gateway (live/sandbox).

![Faculty Bulk Orders](https://img.shields.io/badge/Faculty_Bulk_Orders-8E75B2?style=flat-square) &nbsp; Bulk ordering, reservations, privileges, and billing for faculty.

![Events & Gallery](https://img.shields.io/badge/Events_&_Gallery-EDC22E?style=flat-square) &nbsp; Manage events and a campus photo gallery.

![Auth & Email](https://img.shields.io/badge/Auth_+_Email_Verify-546E7A?style=flat-square) &nbsp; JWT auth with email verification (Nodemailer / SMTP).

![Analytics](https://img.shields.io/badge/Admin_Analytics-4285F4?style=flat-square) &nbsp; Orders, payments, and usage insights with Recharts.

---

## 🧰 Tech Stack

| Layer | Technology |
| ----- | ---------- |
| Frontend | React + TypeScript + Vite |
| UI | Tailwind CSS · shadcn/ui (Radix UI) · Lucide icons |
| State / data | TanStack Query · React Router · React Hook Form + Zod |
| Charts | Recharts |
| Backend | Node.js + Express |
| Database | MongoDB (Mongoose) |
| Auth | JWT + bcrypt · email verification (Nodemailer) |
| Payments | SSLCommerz |
| Storage / extras | Supabase |
| Deployment | Vercel (frontend + backend) |

---

## 🚀 Local Setup

```bash
# 1. Install frontend deps
npm install

# 2. Install backend deps
npm --prefix backend install

# 3. Run both (in separate terminals)
npm run dev            # frontend  → http://localhost:8080
npm run dev:backend    # backend API
```

### Environment Variables

**Frontend** (`.env`):

| Variable | Purpose |
| -------- | ------- |
| `VITE_API_BASE_URL` | Backend API base URL |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase client |

**Backend** (`backend/.env`):

| Variable | Purpose |
| -------- | ------- |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Token signing secret |
| `PORT`, `FRONTEND_URL`, `BACKEND_URL`, `APP_URL` | Server + CORS/redirect URLs |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Email (verification) |
| `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `SSLCOMMERZ_IS_LIVE` | Payment gateway |

---

## 🧪 Tests

```bash
npm test               # Vitest
```

---

## 📁 Project Structure

```
src/
  pages/         Landing, Menu, Orders, Dashboard, Faculty*, Admin* screens
  components/    reusable UI (shadcn/ui based)
  contexts/      auth & app state
  integrations/  Supabase and API clients
  hooks/ lib/ types/
backend/
  src/           Express server, routes, models (Mongoose), auth, payments, email
public/          static assets (favicon, gallery images)
```

---

## 📄 License

Released under the MIT License.
