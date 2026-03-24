<div align="center">

# ⚡ OPS-TRACE

### Inventory, Logistics & Operations Traceability System

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=flat-square&logo=fastapi)](https://fastapi.tiangolo.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=flat-square&logo=supabase)](https://supabase.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow?style=flat-square)](LICENSE)

*End-to-end traceability for distributed warehouse and logistics operations*

</div>

---

## 🗺️ Overview

**OPS-TRACE** is a modular traceability platform designed to manage inventory, logistics, and operational workflows across distributed environments — warehouses, production lines, and logistics nodes.

The system is built around three core concepts:

| Concept | Description |
|---|---|
| **Part** | What it is — a physical component identified by a fixed-length part number |
| **Logistic Unit** | How it is packaged — a serialized unit with packaging type and quantity encoded in its ID |
| **Transaction** | Where it moves — transfers and orders that link units to locations across time |

---

## ✨ Features

- 📦 **Inventory Dashboard** — Real-time aggregated stock view across all locations
- 🏭 **Location Management** — Per-warehouse stock drill-down
- 🔁 **Transfer Tracking** — Full movement history with source → destination routing
- 📋 **Logistic Unit Registry** — Searchable unit database with auto-generated OPS-TRACE codes
- 🚨 **Incident Log** — Severity-coded operational issue tracker
- 🔍 **Hierarchical Traceability** — Units → Boxes → Pallets with parent-child relationships
- 📱 **QR Code System** *(planned)* — Scannable codes linking to item detail and movement history

---

## 🏗️ Architecture

```
OpsTrace/
├── backend/               # FastAPI (Python)
│   ├── main.py            # API routes & business logic
│   ├── schema.sql         # PostgreSQL schema (apply in Supabase)
│   ├── seed.sql           # Sample data for development
│   └── requirements.txt   # Python dependencies
│
└── frontend/              # Next.js 16 (TypeScript + Tailwind)
    └── src/
        ├── app/
        │   ├── page.tsx            # Dashboard
        │   ├── locations/          # Location inventory view
        │   ├── transfers/          # Transfer management
        │   ├── units/              # Logistic unit registry
        │   └── incidents/          # Incident tracker
        ├── components/
        │   └── Sidebar.tsx         # Navigation
        └── utils/supabase/
            └── client.ts           # Supabase client
```

---

## 🆔 Identifier System

OPS-TRACE uses structured, fixed-length identifiers for every entity in the system.

### Part Number
```
PART-[CATEGORY]-[ID]
PART-MOV-000123    →  Movement Sensor Module
PART-DIA-000789    →  Diagnostic Controller Board
```

### Logistic Unit ID
```
[PART_NUMBER]-[TYPE][QTY]-[SERIAL]
PART-MOV-000123-B12-000145   →  Box of 12 units, serial 000145
PART-MOV-000123-L10-000032   →  Blister of 10 units, serial 000032
```

| Code | Type | Example |
|------|------|---------|
| `U` | Unit | `U01` |
| `B` | Box | `B12`, `B06` |
| `L` | Blister | `L10` |
| `MIX` | Mixed Pallet | `MX00` |

### Transfer ID
```
TRF-[FROM]-[TO]-[DATE]-[SEQ]
TRF-MAD-BAR-20260320-0001
```

### Pallet ID
```
PAL-[LOCATION]-[DATE]-[SERIAL]
PAL-MAD-20260320-0001
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | Next.js 16, TypeScript, Tailwind CSS |
| **Backend** | FastAPI (Python 3.11+) |
| **Database** | PostgreSQL via Supabase |
| **Icons** | Lucide React |

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- Python 3.11+
- A [Supabase](https://supabase.com) project

### 1. Clone the repository

```bash
git clone https://github.com/rogergarciapages/OpsTrace.git
cd OpsTrace
```

### 2. Set up the database

In your Supabase project → **SQL Editor**, run in order:

```bash
# 1. Create the schema
backend/schema.sql

# 2. Load sample data (optional)
backend/seed.sql

# 3. Disable RLS for development (or add policies for production)
backend/rls_fix.sql
```

### 3. Configure the frontend

```bash
cd frontend
cp .env.local.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 5. Run the backend (optional)

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

API docs available at [http://localhost:8000/docs](http://localhost:8000/docs)

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/inventory` | Aggregated stock across all locations |
| `GET` | `/inventory/{location_code}` | Stock at a specific location |
| `POST` | `/logistic-unit` | Register a new logistic unit |
| `GET` | `/unit/{code}` | Get unit details by OPS-TRACE code |
| `POST` | `/transfer` | Create a movement between locations |
| `GET` | `/transfer/{id}` | Get transfer details and items |
| `POST` | `/incident` | Log an operational incident |

---

## 🗄️ Database Schema

```
parts             →  Product catalog (SKUs)
locations         →  Warehouse and site registry
logistic_units    →  Packaged units with hierarchical parent support
pallets           →  Mixed-content pallet records
pallet_items      →  Pallet → unit relationships
transfers         →  Movement records between locations
transfer_items    →  Transfer → unit relationships
incidents         →  Operational issue log
```

---

## 🔮 Roadmap

- [x] Parts & logistic unit system
- [x] Transfer tracking
- [x] Inventory dashboard
- [x] Location drill-down
- [x] Incident logging
- [ ] QR code generation per unit/pallet
- [ ] Advanced stock forecasting (`future = current + incoming − outgoing`)
- [ ] Automation engine for reorder triggers
- [ ] Authentication & user roles
- [ ] Docker deployment

---

## 💼 Portfolio Context

> *"Designed and implemented a scalable inventory and logistics traceability system with hierarchical unit tracking, standardized identifiers, and transaction-based movement modeling using PostgreSQL, FastAPI, and Next.js."*

This project demonstrates:
- Real-world logistics domain modeling
- Scalable, parseable identifier design
- Clean separation of concerns (identity / packaging / movement)
- Full-stack integration with a production-grade backend and modern frontend
- Integration-ready REST API architecture

---

## 📄 License

MIT © 2026

