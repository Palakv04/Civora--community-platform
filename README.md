# 🌿 Civora — AI-Powered Community Action Platform

> **Civora** is a production-oriented civic tech platform empowering citizens, municipal workers, and city administration to collaborate on waste management, hazard tracking, and urban cleanliness through artificial intelligence and gamified incentives.

---

## 🏗️ System Architecture & Complete Story Flows

### Normal Civic Issue Flow
```
Citizen
 │
 ├─► 📢 Report Civic Issue
 ├─► 📍 Capture Real GPS Coordinates (Lat / Lng)
 ├─► 📸 Upload Photo
 ├─► 🤖 Gemini AI Waste Classification (Type: Plastic | Severity: High | Confidence: AI-scored)
 ├─► 💾 PostgreSQL DB Save (Complaint ID: CIV-2026-00421)
 ├─► 🏛️ Admin Dashboard + 🗺️ Live Issue Map (updated on load)
 ├─► 🚛 Worker Assignment (Reported ──► Assigned ──► In Progress)
 ├─► 📸 After-Cleanup Photo Upload
 ├─► 🔍 Resolution Verification
 ├─► 🏁 Status: Resolved
 └─► 🪙 +100 Civora Points & 🏆 Leaderboard Boost 🎉
```

### Emergency Civic Reporting Flow
```
Citizen
 │
 ├─► 🚨 Select Hazard Type (Manhole / Wire / Pipeline / Fire)
 ├─► 📍 GPS Auto-Detect (Lat / Lng captured)
 ├─► 📝 Describe the Hazard
 ├─► 💾 High-Priority PostgreSQL Record (status: reported)
 ├─► 🏛️ Admin Dashboard → Priority Queue
 ├─► 👷 Worker / Authority Assignment
 ├─► 🔄 Status: Reported ──► High Priority ──► Assigned ──► In Progress
 └─► ✅ Resolved (Resolved At timestamp saved)
```

> ⚠️ Emergency reports bypass the waste classifier — they go directly to a high-priority DB queue. Gemini AI is only used for **waste image analysis** in normal civic issue reporting.

---

## 🟢 Production Modules (13)

| # | Module | Description | Status |
| :-: | :--- | :--- | :---: |
| 1 | 📢 **Report Civic Issue** | Geo-tagged photo submission for routine waste & cleanliness issues | ✅ Active |
| 2 | 🚨 **Emergency Civic Reporting** | High-priority hazard reporting (Open Manholes, Fallen Wires, Pipeline Bursts, Fires) | ✅ Active |
| 3 | 🤖 **AI Waste Classification** | Multimodal image analysis & severity scoring via Gemini 2.5 Flash | ✅ Active |
| 4 | 🗺️ **Live Issue Map** | Interactive Leaflet + OpenStreetMap spatial visualization with heatmaps | ✅ Active |
| 5 | 🚛 **Waste Collection** | Worker task claiming, status workflow, and after-photo verification | ✅ Active |
| 6 | 📋 **My Complaints** | Database-backed status tracking with dynamic QR codes | ✅ Active |
| 7 | 🏛️ **Admin Dashboard** | Centralized municipal task management, worker assignment, and status filters | ✅ Active |
| 8 | 📊 **Admin Analytics** | Ward heatmaps, resolution velocity charts, and civic metrics | ✅ Active |
| 9 | 🤖 **AI Assistant** | Interactive AI chatbot assisting citizens with civic guidelines | ✅ Active |
| 10 | 🔮 **Waste Hotspot Forecasting** | Predictive analysis identifying recurring waste accumulation zones | ✅ Active |
| 11 | 🪙 **Civora Points & Rewards** | Points-based incentive system for active community contributors | ✅ Active |
| 12 | 🏆 **Leaderboard** | Gamified rankings for top civic champions | ✅ Active |
| 13 | 🛒 **Circular Economy Marketplace** | Platform to buy, sell, or donate reusable scrap and materials | ✅ Active |

---

## 🚨 Emergency Civic Reporting Workflow

Dedicated high-priority channel for critical public infrastructure hazards — **does not use waste classifier**:

- **Hazard Categories**:
  - 🕳️ **Open Manhole**
  - ⚡ **Fallen Electric Wire**
  - 🚰 **Water Pipeline Burst**
  - 🔥 **Waste Fire / Hazard**
- **Database Fields**:
  - `Hazard Type` | `Severity` | `Latitude` | `Longitude` | `Photo` | `Description` | `Reported At` | `Status` | `Assigned To` | `Resolved At`
- **Status Pipeline**:
  `Reported` → `High Priority` → `Assigned` → `In Progress` → `Resolved`

---

## 🚀 End-to-End Story (Recruiter Pitch)

**"What happens after a citizen reports a waste issue?"**

1. **Citizen Submission**: A citizen uploads a photo of a civic issue and captures *real GPS coordinates*.
2. **AI Inference**: **Google Gemini 2.5 Flash** classifies the waste type (*e.g. Plastic*), assesses severity (*High*), and outputs a model-generated confidence score.
3. **Database Record**: The record is saved in **PostgreSQL** with a unique tracking code: `CIV-2026-00421`.
4. **Municipal View**: The issue appears on the **Live Issue Map** and **Admin Dashboard** on next load/refresh.
5. **Worker Dispatch**: A municipal worker claims the task (`Reported` → `Assigned` → `In Progress`).
6. **Resolution Verification**: The worker completes cleanup, uploads an after-cleanup photo, and submits it for verification.
7. **Resolution & Reward**: Upon verification (`Resolved`), the system awards **+100 Civora Points** to the citizen.

---

## 🔐 Authentication & Role-Based Access

| Role | Access | Post-Login Redirect |
|---|---|---|
| `citizen` (default) | Report issues, track complaints, earn rewards | `/` (Home) |
| `worker` | Claim and complete waste collection tasks | `/collect` |
| `admin` | Admin dashboard, analytics, worker assignment | `/admin/dashboard` |

Passwords are stored as **SHA-256 salted hashes** in PostgreSQL. No plain-text passwords are ever saved.

---

## 🧪 Demo Account (for Recruiters & Testing)

Create an account via the Sign Up form, then promote it to `admin` directly in the database:

```sql
-- Promote a user to admin role
UPDATE users SET role = 'admin' WHERE email = 'your@email.com';
```

**Citizen test account** — sign up normally via the UI.

**Admin test account:**
1. Sign up with any email + password
2. Run the SQL above in your Neon DB console
3. Sign in → auto-redirected to `/admin/dashboard`

---

## 📊 Database Architecture (Mermaid ER Diagram)

```mermaid
erDiagram
    USERS ||--o{ REPORTS : "files"
    USERS ||--o{ REWARDS : "earns"
    USERS ||--o{ TRANSACTIONS : "receives"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ COLLECTED_WASTES : "cleans"
    USERS ||--o{ EMERGENCY_REPORTS : "submits"
    REPORTS ||--o| COLLECTED_WASTES : "resolved_by"

    USERS {
        int id PK
        varchar email UK
        varchar name
        varchar role "citizen | worker | admin"
        varchar password_hash
        timestamp created_at
    }

    REPORTS {
        int id PK
        int user_id FK
        varchar complaint_id UK
        varchar location
        varchar waste_type
        varchar amount
        text image_url
        varchar status "pending | under_review | in_progress | resolved"
        jsonb verification_result "AI classification data"
        timestamp created_at
    }

    REWARDS {
        int id PK
        int user_id FK
        int points
        varchar level
        timestamp updated_at
    }

    TRANSACTIONS {
        int id PK
        int user_id FK
        int amount
        varchar type "earned | redeemed"
        varchar description
        timestamp created_at
    }

    COLLECTED_WASTES {
        int id PK
        int report_id FK
        int collector_id FK
        timestamp collection_date
        varchar status
    }

    EMERGENCY_REPORTS {
        int id PK
        int user_id FK
        varchar hazard_type "manhole | electric | water | fire"
        varchar severity "critical | high"
        varchar location
        varchar status "reported | high_priority | assigned | resolved"
        timestamp created_at
    }
```

---

## 🏛️ System Data Flow & Architecture

```mermaid
sequenceDiagram
    autonumber
    actor Citizen
    participant Client as Next.js 14 App (App Router)
    participant Gemini as Gemini 2.5 Flash Vision
    participant DB as PostgreSQL (Neon DB + Drizzle)
    actor Admin as Municipal Admin / Volunteer

    Citizen->>Client: 1. Upload photo & auto-detect GPS
    Client->>Gemini: 2. Multimodal image analysis prompt
    Gemini-->>Client: 3. Detected issue, severity & suggested action
    Citizen->>Client: 4. Confirm & submit complaint
    Client->>DB: 5. Store record, generate CIV-XXXX & QR
    DB-->>Client: 6. Award initial points (+50 pts)
    Admin->>Client: 7. View Live Hotspots Map & Admin Queue
    Admin->>DB: 8. Verify & Assign worker/volunteer
    Admin->>Client: 9. Upload after-cleanup proof photo
    Client->>DB: 10. Update status to 'resolved'
    DB-->>Citizen: 11. Idempotent XP awarded & timeline updated
```

---

## 🎬 90-Second Recruiter Demo Script & Pitch

| Timecode | Scene | Voiceover / Visual Action |
| :--- | :--- | :--- |
| **00:00 - 00:10** | **The Problem** | *"Civic grievance redressal is often broken — issues get lost in bureaucratic silos with zero transparency and no citizen incentives."* |
| **00:10 - 00:25** | **Introducing Civora** | *"Civora bridges citizens, AI vision, and municipal administration into a single real-time collaborative platform."* |
| **00:25 - 00:45** | **Flagship 4-Step Report** | *[Shows 4-step wizard]* *"Citizen uploads a photo, GPS is auto-captured, Gemini 2.5 Flash analyzes severity instantly, and a trackable complaint ID is generated."* |
| **00:45 - 01:05** | **Spatial Map & Hotspots** | *[Shows interactive Leaflet Map]* *"Municipal admins filter active hotspots by category and severity with predictive overflow intelligence."* |
| **01:05 - 01:20** | **Admin & Volunteer Action** | *[Shows Admin Dispatch & Volunteer Dashboard]* *"Admins verify issues and dispatch workers. Volunteers claim tasks, submit after-cleanup proof, and resolve the queue."* |
| **01:20 - 01:30** | **Points & Verification** | *[Shows transparent timeline & XP rewards]* *"Idempotent reward transactions award XP, updating public leaderboards and closing the loop."* |

---

## 🛠️ Tech Stack & Architecture

- **Frontend**: Next.js 14 (App Router), React 18, TailwindCSS, Lucide Icons, Framer Motion
- **AI Engine**: Google Gemini 2.5 Flash Vision API (multimodal waste image analysis)
- **Database & ORM**: PostgreSQL (Neon Serverless DB) + Drizzle ORM
- **Spatial Engine**: Leaflet, CartoDB Tiles, OpenStreetMap Nominatim Geocoding
- **Session & Auth**: Email & Password Authentication (SHA-256 salted hash), Local Storage Session Control

