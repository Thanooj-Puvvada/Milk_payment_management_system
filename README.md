# Milk Payment Management System

## Overview

The Milk Payment Management System is a full-stack web application developed to simplify milk collection and payment management for dairy businesses. The system records daily milk collection, maintains supplier and distributor information, calculates payments based on milk quantity and fat percentage, and generates payment reports.

---

## Features

- Customer Management
- Supplier Management
- Distributor Management
- Daily Milk Collection Recording
- Quantity and Fat Percentage Tracking
- Automated Payment Calculation
- Payment Report Generation
- PDF Export
- CRUD Operations
- REST API Integration

---

## Technology Stack

### Frontend
- React.js
- React Router
- Axios
- HTML
- CSS
- JavaScript

### Backend
- Django
- Django REST Framework

### Database
- SQLite

### Libraries
- jsPDF
- jsPDF-AutoTable

---

## Project Structure

```
Milk_payment_management_system/
│
├── backend/
│   ├── manage.py
│   ├── api/
│   ├── models.py
│   ├── views.py
│   └── urls.py
│
├── frontend/
│   ├── src/
│   ├── components/
│   ├── pages/
│   └── App.js
│
├── db.sqlite3
└── README.md
```

---

## Installation

### Clone the repository

```bash
git clone https://github.com/Thanooj-Puvvada/Milk_payment_management_system.git
cd Milk_payment_management_system
```

### Backend

```bash
python -m venv venv
```

Activate the virtual environment.

Install dependencies.

```bash
pip install -r requirements.txt
```

Apply migrations.

```bash
python manage.py migrate
```

Run the Django server.

```bash
python manage.py runserver
```

### Frontend

```bash
cd frontend
npm install
npm start
```

The frontend runs on:

```
http://localhost:3000
```

The backend API runs on:

```
http://127.0.0.1:8000
```

---

## Screenshots

Include screenshots of:

- Home Page
- Customer Management
- Supplier Management
- Distributor Management
- Payment Report
- PDF Generation

---

## Future Enhancements

- Authentication and Authorization
- Role-Based Access Control
- Monthly Analytics Dashboard
- Online Payment Integration
- Email Notifications
- Docker Deployment
- Kubernetes Deployment
- Cloud Database Support

---

## Author

**Puvvada Thanooj Karthikeya**
