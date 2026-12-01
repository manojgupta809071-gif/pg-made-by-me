# PG HELP — Backend Architecture & MongoDB Atlas Deployment Guide

This document describes the production backend architecture, database schema, REST API specifications, Google Maps & Places live integration, role-based authorization matrix, and **MongoDB Atlas** setup instructions for **PG HELP**.

---

## 1. Database Architecture: MongoDB Atlas & Prisma ORM

The application uses **Next.js 16 (App Router)** and **Prisma ORM** configured with the native MongoDB provider:

### Prisma MongoDB Data Source (`prisma/schema.prisma`):
```prisma
datasource db {
  provider = "mongodb"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}
```

### MongoDB Collections Mapping:
| Prisma Model | MongoDB Collection | Description | Primary Key / Index |
|---|---|---|---|
| `College` | `colleges` | 8 Bangalore Campuses (BMSCE, RVCE, RIT, PESU, BIT, DSCE, Christ, Jain) | `_id: ObjectId`, `slug: unique` |
| `User` | `users` | Role-based users (`student`, `landlord`, `admin`) with hashed passwords | `_id: ObjectId`, `email: unique` |
| `Property` | `properties` | Bangalore PGs, Hostels, and Flats with coordinates, rent, sharing, amenities | `_id: String` (e.g. `bms-paradise-boys-pg`) |
| `Review` | `reviews` | Authentic student ratings (Food, Cleanliness, Safety, Wi-Fi, Pros/Cons) | `_id: ObjectId`, `propertyId`, `userId` |
| `SavedProperty` | `saved_properties` | User bookmarks & saved stays | `_id: ObjectId`, unique `[userId, propertyId]` |

---

## 2. Setting Up MongoDB Atlas (Step-by-Step)

Follow these steps to connect your own free MongoDB Atlas cluster:

### Step 1: Create a Free MongoDB Atlas Account & Cluster
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) and sign up / log in.
2. Click **Create** to deploy a database.
3. Select the **M0 Free** shared cluster (Free forever, 512 MB storage).
4. Choose a cloud provider and region closest to your users (e.g., `AWS / ap-south-1 Mumbai` for India).
5. Name your cluster (e.g. `pghelp-cluster`) and click **Create Deployment**.

### Step 2: Configure Network Access & IP Whitelist
1. In the Atlas sidebar, navigate to **Security > Network Access**.
2. Click **Add IP Address**.
3. Select **Allow Access from Anywhere** (`0.0.0.0/0`) or add your current development IP.
4. Click **Confirm**.

### Step 3: Create a Database User
1. In the Atlas sidebar, navigate to **Security > Database Access**.
2. Click **Add New Database User**.
3. Authentication Method: **Password**.
4. Set a Username (e.g. `pghelp_admin`) and a strong Password (e.g. `PgHelpSecure2026!`).
5. Role: **Read and write to any database** (Atlas admin or dbAdmin).
6. Click **Add User**.

### Step 4: Get Your Connection String
1. In the Atlas sidebar, go to **Database > Clusters**.
2. Click **Connect** next to your cluster.
3. Choose **Drivers** (Node.js).
4. Copy the connection string format:
   ```text
   mongodb+srv://<username>:<password>@cluster0.xxxx.mongodb.net/pghelp?retryWrites=true&w=majority
   ```
5. Replace `<username>` and `<password>` with your database user credentials.
6. Make sure the database name is specified as `/pghelp` right before `?retryWrites=true`.

---

## 3. Environment Configuration (`.env`)

In your project root, configure `.env` (or copy from `.env.example`):

```bash
# MongoDB Atlas Database Connection
DATABASE_URL="mongodb+srv://pghelp_admin:YOUR_PASSWORD@cluster0.xxxx.mongodb.net/pghelp?retryWrites=true&w=majority"

# Authentication Secret (Used for signing secure JWT HTTP-only cookies)
JWT_SECRET="pghelp-super-secure-jwt-secret-key-2026-production"

# Google Maps Platform API Keys (Optional - has full offline Bangalore fallback)
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=""
GOOGLE_MAPS_SERVER_API_KEY=""
```

---

## 4. Push Schema & Seed MongoDB Atlas

After setting your `DATABASE_URL` in `.env`, run:

```bash
# 1. Generate Prisma Client for MongoDB
npx prisma generate

# 2. Push Schema & Create Atlas Indexes
npx prisma db push

# 3. Seed MongoDB Atlas with Bangalore Colleges, Properties, Reviews & Users
npm run seed
# OR
npx tsx prisma/seed.ts
```

### Pre-Configured Bangalore Seed Data Includes:
- **8 Bangalore Engineering & University Campuses**:
  - BMSCE (Basavanagudi)
  - RVCE (Mysuru Road / Kengeri)
  - Ramaiah Institute of Technology - RIT (Mathikere)
  - PES University - PESU (Banashankari)
  - Bangalore Institute of Technology - BIT (V.V. Puram)
  - Dayananda Sagar College of Engineering - DSCE (Kumaraswamy Layout)
  - Christ University (Hosur Road / S.G. Palya)
  - Jain University (Jayanagar)
- **16+ Real Bangalore PGs, Hostels & Flats** with authentic street addresses, real GPS coordinates, rent tiers, sharing types, amenities, and commute distances.
- **Student Reviews** with category scores (Food, Cleanliness, Safety, Wi-Fi) and live calculated average ratings.
- **Pre-configured Demo Accounts**:
  | Role | Email | Password | Details |
  |---|---|---|---|
  | **Student** | `student@pghelp.in` | `student123` | Aarav Sharma (BMSCE) |
  | **Student** | `sneha@pghelp.in` | `student123` | Sneha Patel (RIT) |
  | **Landlord** | `landlord@pghelp.in` | `landlord123` | Venkatesh Rao (+91 98450 12345) |
  | **Landlord** | `suresh@pghelp.in` | `landlord123` | Suresh Gowda (+91 99165 30796) |

---

## 5. Running the Application Locally

```bash
# Start Next.js development server
npm run dev
```

Open your browser at:
**[http://localhost:3000](http://localhost:3000)**

---

## 6. API Security & Role-Based Authorization Matrix

| Endpoint | Method | Required Role | Description |
|---|---|---|---|
| `/api/auth/register` | `POST` | Public | Registers a new Student or Landlord user |
| `/api/auth/login` | `POST` | Public | Validates credentials; sets `pghelp_session_token` |
| `/api/auth/logout` | `POST` | Public | Clears session cookie |
| `/api/auth/me` | `GET` | Public | Returns current authenticated user session |
| `/api/colleges` | `GET` | Public | Returns Bangalore colleges with listing counts |
| `/api/colleges/:slug` | `GET` | Public | Returns college details and nearby verified stays |
| `/api/properties` | `GET` | Public | Search & filter properties by college, budget, gender, etc. |
| `/api/properties` | `POST` | `landlord` or `admin` | Creates a new accommodation listing |
| `/api/properties/:id` | `GET` | Public | Property details, amenities, owner contact, and reviews |
| `/api/properties/:id` | `PATCH` | Property Owner or `admin` | Updates property details, rent, photos, or location |
| `/api/properties/:id` | `DELETE`| Property Owner or `admin` | Removes property listing and cascades reviews |
| `/api/properties/:id/reviews`| `GET` | Public | Returns all reviews & category averages for a property |
| `/api/properties/:id/reviews`| `POST`| `student` or `admin` | Submits student review & recalculates averageRating |
| `/api/reviews/:id` | `PATCH` | Review Author or `admin` | Edits existing review |
| `/api/reviews/:id` | `DELETE`| Review Author or `admin` | Deletes review & recalculates property average rating |
| `/api/saved` | `GET` | Public | Returns user's bookmarked stays |
| `/api/saved` | `POST` | Public | Bookmarks a property |
| `/api/saved/:id` | `DELETE`| Public | Removes property from bookmarks |
| `/api/maps/sync` | `POST` | Public / Admin | Syncs Bangalore locations from Google Places API (New) |
| `/api/ai/chat` | `POST` | Public | AI PG Assistant: natural language search, comparisons & summaries |

---

## 7. Google Maps & Places Setup Instructions

1. Open [Google Cloud Console](https://console.cloud.google.com).
2. Enable:
   - **Maps JavaScript API**
   - **Places API (New)**
   - **Geocoding API**
3. Generate keys:
   - Client Key (`NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`): Restrict to website domain (`http://localhost:3000/*`).
   - Server Key (`GOOGLE_MAPS_SERVER_API_KEY`): For server-side sync in `/api/maps/sync`.
4. *Graceful offline vector map is automatically displayed if API keys are not provided.*

---

## 8. AI PG Assistant Configuration (Google Gemini & MongoDB Atlas)

The **PG AI Assistant** uses Google Gemini grounded in your real MongoDB Atlas database records (accommodations, rent, sharing, food, amenities, and real student reviews).

### Step 1: Get a Free Gemini API Key
1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey).
2. Sign in with your Google Account and click **Create API Key**.
3. Copy your key.

### Step 2: Configure Environment Variables
In `.env` (or Vercel / production environment settings):
```env
# Google Gemini API Key
GEMINI_API_KEY="AIzaSy..."

# Model override (defaults to gemini-1.5-flash)
GEMINI_MODEL="gemini-1.5-flash"
```

### Step 3: Zero-Config Resilience
- If `GEMINI_API_KEY` is not yet configured, the system seamlessly falls back to an intelligent database rule-based engine that parses budgets, colleges, room types, food, and comparisons directly from your MongoDB Atlas collections without breaking or throwing errors.

