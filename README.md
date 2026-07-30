# 🥛 Milk Payment Management System

A full-stack web application developed to streamline milk collection and payment management for dairy businesses. The system automates daily milk collection records, calculates payments based on quantity and fat percentage, and manages suppliers, distributors, and customer information efficiently.

---

## 📖 Project Overview

The Milk Payment Management System is designed to replace manual record-keeping in dairy collection centers. It provides an organized platform for maintaining milk collection records, calculating payments, and generating reports, thereby improving accuracy and reducing administrative effort.

---

## ✨ Features

- 👤 Customer Management
- 🚚 Supplier Management
- 🏪 Distributor Management
- 🥛 Daily Milk Collection Recording
- 📊 Quantity and Fat Percentage Tracking
- 💰 Automated Payment Calculation
- 📅 Session-wise (AM/PM) Record Management
- 📄 PDF Report Generation
- 🔍 Search and View Records
- ✏️ Add, Update, and Delete Records (CRUD Operations)

---

## 🛠 Tech Stack

### Frontend
- React.js
- React Router
- Axios
- HTML5
- CSS3
- JavaScript

### Backend
- Django
- Django REST Framework

### Database
- SQLite

### Additional Libraries
- jsPDF
- jsPDF-AutoTable

---

## 📂 Project Structure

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

## ⚙️ Installation

### 1. Clone the Repository

```bash
git clone https://github.com/Thanooj-Puvvada/Milk_payment_management_system.git
```

```bash
cd Milk_payment_management_system
```

---

## Backend Setup

Create a virtual environment

```bash
python -m venv venv
```

Activate it

### Windows

```bash
venv\Scripts\activate
```

### Install dependencies

```bash
pip install -r requirements.txt
```

Run migrations

```bash
python manage.py migrate
```

Start Django Server

```bash
python manage.py runserver
```

---

## Frontend Setup

Move to frontend directory

```bash
cd frontend
```

Install packages

```bash
npm install
```

Start React application

```bash
npm start
```

The application will run at

```
http://localhost:3000
```

Backend API

```
http://127.0.0.1:8000
```

---

## 📸 Screenshots

Add screenshots here after running the application.

Example:

- Login Page
- Dashboard
- Supplier Management
- Customer Management
- Payment Report
- PDF Generation

---

## 🎯 Objectives

- Digitize milk collection management.
- Reduce manual calculation errors.
- Automate payment calculations.
- Maintain secure supplier and distributor records.
- Improve operational efficiency for dairy businesses.

---

## 🚀 Future Enhancements

- User Authentication and Authorization
- Online Payment Integration
- SMS/Email Notifications
- Dashboard Analytics
- Monthly and Yearly Reports
- Cloud Database Integration
- Mobile Application

---

## 👨‍💻 Author

**Puvvada Thanooj Karthikeya**

---

## 📜 License

This project is developed for academic and learning purposes.
