# Milk Payment Management System

<p align="left">
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=0f172a" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" />
  <img alt="Django" src="https://img.shields.io/badge/Django-5.2-092E20?logo=django&logoColor=white" />
  <img alt="Database" src="https://img.shields.io/badge/DB-SQLite%20%7C%20PostgreSQL-4169E1?logo=postgresql&logoColor=white" />
</p>

A full-stack web application built to simplify daily dairy operations—covering milk collection and distribution tracking, customer management, fat-based payment calculation, profit monitoring, PDF receipts, and direct customer payment notifications.

---

## Overview

The Milk Payment Management System replaces manual dairy ledgers with a clean, responsive dashboard. It supports:

- **Customer Management** — Maintain a searchable directory of suppliers and distributors.
- **Daily Milk Tracking** — Record morning/evening (`AM`/`PM`) quantities and fat percentages individually or in bulk.
- **Advances & Billing** — Track cash advances or deductions and calculate accurate net payables using configurable fat rates.
- **Analytics & Reports** — Monitor daily volumes, margins, and 7-day trends, with instant PDF receipt and CSV export.
- **Payment Notifications** — Track settlement status and deliver itemized payment summaries directly via WhatsApp or optional SMS.
- **Secure Access** — Token-based admin authentication and in-app password management.

---

## Tech Stack

- **Frontend:** React 19, Vite 8, React Router
- **Backend:** Django 5.2, Django REST Framework, `xhtml2pdf`
- **Database:** SQLite (local) / PostgreSQL (production)

---

## Quick Start

```bash
git clone https://github.com/Thanooj-Puvvada/Milk_payment_management_system.git
cd Milk_payment_management_system
```

**Backend**
```powershell
cd backend
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
.\venv\Scripts\python.exe manage.py migrate
.\venv\Scripts\python.exe manage.py runserver
```

**Frontend**
```powershell
cd frontend
npm install
npm start
```

---

## Author

**Puvvada Thanooj Karthikeya**
