# 📚 ClassMate LK

A full-stack **tuition class management system** for Sri Lankan tuition teachers, students and parents.
Teachers manage classes, students, attendance and monthly fees; students see their classes, attendance and payment history; parents follow their child's attendance and payments.

![Java](https://img.shields.io/badge/Java-21-orange)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4-6DB33F)
![React](https://img.shields.io/badge/React-19-61DAFB)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-336791)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED)

> 🔗 **Live demo:** _coming soon_

---

## 🎥 Demo

<!-- Drag and drop your demo video here on GitHub -->

## 📸 Screenshots

| Login | Teacher dashboard |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Dashboard](docs/screenshots/teacher-dashboard.png) |

| Attendance | Payments |
|---|---|
| ![Attendance](docs/screenshots/attendance.png) | ![Payments](docs/screenshots/payments.png) |

---

## ✨ Features

### 👩‍🏫 Teacher
- Create, edit and delete classes (subject, grade, day, time, monthly fee)
- Add and remove students from a class
- Mark attendance by date (Present / Absent / Late) with a daily summary
- Record monthly fee payments and see paid / unpaid students and totals
- Upload class notes as PDF files (up to 10 MB) for students to download

### 🎓 Student
- Dashboard with enrolled classes and overall attendance percentage
- Attendance history and payment history
- Download the PDF notes of enrolled classes
- Add or remove parents who can follow their progress

### 👪 Parent
- Read-only dashboard with a child's classes, attendance and payment history
- Switch between children when more than one is linked

### 🔐 Security
- Register and log in with **JWT** authentication (signature, expiry and issuer are checked on every request)
- Role-based access (**TEACHER**, **STUDENT**, **PARENT**)
- Passwords hashed with **BCrypt**, strong password rules on register
- **Brute-force protection:** an account is locked for 15 minutes after 5 wrong passwords
- Login answers the same way for unknown emails and wrong passwords, so attackers cannot find out which emails are registered
- The backend refuses to start with a weak or example `JWT_SECRET`
- Teachers can only change their own classes
- Parents only see students who added them
- Class notes can only be downloaded by the class teacher and enrolled students; uploads are checked by file content, not just the file name
- Security headers on the frontend (Content-Security-Policy, X-Frame-Options, nosniff) and the backend container runs as a non-root user

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite, Tailwind CSS, React Router, Axios |
| **Backend** | Java 21, Spring Boot 4, Spring Security, Spring Data JPA, Bean Validation |
| **Auth** | JWT (Spring OAuth2 Resource Server), BCrypt |
| **Database** | PostgreSQL 18 |
| **API docs** | Swagger / OpenAPI (springdoc) |
| **Testing** | JUnit 5, Mockito |
| **DevOps** | Docker, Docker Compose, nginx |

---

## 🏗️ Architecture

```
React (Vite + nginx)  ──JWT──▶  Spring Boot REST API  ──JPA──▶  PostgreSQL
     :3000                           :8080                        :5432
```

Backend follows a layered structure:

```
backend/src/main/java/lk/classmate/backend
├── config/        Security, JWT, CORS, OpenAPI
├── controller/    REST endpoints
├── service/       Business rules
├── repository/    Spring Data JPA
├── entity/        JPA entities (User, TuitionClass, Enrollment, Attendance, Payment, ParentLink, ClassNote)
├── dto/           Request / response objects
└── exception/     Global error handling
```

---

## 🚀 Getting Started

### Option 1: Docker (recommended)

**Requirements:** [Docker Desktop](https://www.docker.com/products/docker-desktop/)

```bash
git clone https://github.com/Mihiniii/classmate-lk.git
cd classmate-lk
cp .env.example .env      # then edit the values in .env
openssl rand -base64 48   # paste the output as JWT_SECRET in .env
docker compose up --build
```

| Service | URL |
|---|---|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8080 |
| Swagger UI | http://localhost:8080/swagger-ui/index.html |

### Option 2: Run locally

**Requirements:** Java 21, Node.js 20+, PostgreSQL

1. Create a database named `classmate_db`
2. Start the backend with these environment variables:
```
   DB_PASSWORD=your_postgres_password
   JWT_SECRET=<output of: openssl rand -base64 48>
```
   Optional: `SWAGGER_ENABLED=false` hides Swagger UI, `SHOW_SQL=true` logs SQL queries, `APP_TIMEZONE` (default `Asia/Colombo`).
```bash
   cd backend
   ./mvnw spring-boot:run
```
3. Start the frontend:
```bash
   cd frontend
   npm install
   npm run dev
```
4. Open http://localhost:5173

---

## 📡 API Overview

| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Create an account |
| POST | `/api/auth/login` | Public | Log in and receive a JWT |
| GET | `/api/users/me` | Any | Current user |
| GET / POST | `/api/classes` | Any / Teacher | List or create classes |
| GET | `/api/classes/my` | Teacher | My classes |
| PUT / DELETE | `/api/classes/{id}` | Teacher (owner) | Update or delete a class |
| GET / POST | `/api/classes/{id}/students` | Teacher (owner) | List or add students |
| DELETE | `/api/classes/{id}/students/{studentId}` | Teacher (owner) | Remove a student |
| GET / POST | `/api/classes/{id}/attendance` | Teacher (owner) | View or mark attendance |
| GET / POST | `/api/classes/{id}/payments` | Teacher (owner) | Monthly summary or record a payment |
| DELETE | `/api/classes/{id}/payments/{paymentId}` | Teacher (owner) | Undo a payment |
| GET / POST | `/api/classes/{id}/notes` | Teacher (owner), enrolled student / Teacher (owner) | List notes or upload a PDF |
| GET | `/api/classes/{id}/notes/{noteId}/file` | Teacher (owner), enrolled student | Download a note |
| DELETE | `/api/classes/{id}/notes/{noteId}` | Teacher (owner) | Delete a note |
| GET | `/api/students/me/classes` | Student | My classes |
| GET | `/api/students/me/attendance` | Student | My attendance |
| GET | `/api/students/me/payments` | Student | My payments |
| GET | `/api/students/me/notes` | Student | Notes of my classes |
| GET / POST | `/api/students/me/parents` | Student | List my parents or add one by email |
| DELETE | `/api/students/me/parents/{parentId}` | Student | Remove a parent |
| GET | `/api/parents/me/children` | Parent | My linked children |
| GET | `/api/parents/me/children/{childId}/classes` | Parent (linked) | A child's classes |
| GET | `/api/parents/me/children/{childId}/attendance` | Parent (linked) | A child's attendance |
| GET | `/api/parents/me/children/{childId}/payments` | Parent (linked) | A child's payments |

Full interactive documentation is available in **Swagger UI**.

---

## 🧪 Tests

```bash
cd backend
./mvnw test
```

Unit tests cover business rules such as duplicate payments, invalid months, parent access to a child's data, PDF upload checks, login lockout and password limits, using JUnit 5 and Mockito.

---

## 🗺️ Roadmap

- [x] Parent role to follow a child's attendance and payments
- [x] Upload class notes (PDF)
- [ ] Exam marks
- [ ] QR code attendance
- [ ] Online payments with PayHere

---

## 👩‍💻 Author

**Mihini Weerasekara**
Final-year Computer Science undergraduate, Uva Wellassa University of Sri Lanka

[GitHub](https://github.com/Mihiniii) 