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

| Login | Teacher: weekly timetable |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Teacher dashboard](docs/screenshots/teacher-dashboard.png) |

| Class overview | Attendance |
|---|---|
| ![Class overview](docs/screenshots/class-details.png) | ![Attendance](docs/screenshots/attendance.png) |

| Payments | Student dashboard |
|---|---|
| ![Payments](docs/screenshots/payments.png) | ![Student dashboard](docs/screenshots/student-dashboard.png) |

<p align="center">
  <img src="docs/screenshots/mobile.png" alt="Attendance on a phone" width="260" /><br />
  <sub>Works on phones too: the sidebar becomes a menu and lists stack vertically.</sub>
</p>

> Screenshots use sample data.

---

## ✨ Features

### 👩‍🏫 Teacher
- Create, edit and delete classes (subject, grade, day, time, monthly fee)
- Weekly timetable sorted by day and time, with today's classes highlighted, total classes and teaching hours per week
- Add and remove students from a class
- Mark attendance by date (Present / Absent / Late) with a daily summary and a one-click **Mark all present**
- Record monthly fee payments and see paid / unpaid students, collected vs expected amount
- Upload class notes as PDF files (up to 10 MB) for students to download

### 🎓 Student
- Dashboard with enrolled classes, attendance percentage per class and this month's paid / unpaid status
- Attendance history and payment history, filterable by class
- Download the PDF notes of enrolled classes
- Add or remove parents who can follow their progress

### 👪 Parent
- Read-only dashboard with a child's classes, attendance and payment history
- Switch between children when more than one is linked

### 🖥️ Interface
- Sidebar navigation with a breadcrumb trail on every page (e.g. *Classes › Chemistry › Attendance*)
- Clean navy and blue theme with data tables, status badges and summary cards
- Responsive: on phones the sidebar turns into a menu and lists stack vertically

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

Frontend structure:

```
frontend/src
├── api/           Axios client (adds the JWT, handles expired sessions)
├── components/    App layout (sidebar, page header), forms, shared tables and cards
├── context/       Logged-in user (AuthContext)
├── pages/         One page per screen (login, dashboards, class, attendance, payments)
├── utils/         Formatting (LKR, dates, schedule) and form validation
└── index.css      Design system: theme colours, buttons, inputs, cards, badges, tables
```

---

## 🚀 Getting Started

### Option 1: Docker (recommended)

**Requirements:** [Docker Desktop](https://www.docker.com/products/docker-desktop/)

1. Start **Docker Desktop** and wait until it says *Engine running*.
2. Clone the project and create your `.env` file:
```bash
git clone https://github.com/Mihiniii/classmate-lk.git
cd classmate-lk
cp .env.example .env      # then edit the values in .env
```
3. In `.env`, set `DB_PASSWORD` to any strong password and `JWT_SECRET` to a long random string. Generate one with:
```bash
openssl rand -base64 48
```
   On Windows without OpenSSL, use PowerShell:
```powershell
$b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
```
4. Build and start everything:
```bash
docker compose up --build
```
   The first build takes a few minutes. After that, `docker compose up` is enough (add `--build` only after changing the code). Stop it with `Ctrl+C` or `docker compose down`.

| Service | URL |
|---|---|
| **App (open this)** | http://localhost:3000 |
| Backend API | http://localhost:8080 |
| Swagger UI | http://localhost:8080/swagger-ui/index.html |

> The backend is an API only, so opening http://localhost:8080 directly shows an empty page (HTTP 401). That is expected; use the app on port 3000.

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

### Troubleshooting

| Problem | Fix |
|---|---|
| `failed to connect to the docker API ... dockerDesktopLinuxEngine` | Docker Desktop is not running. Open it, wait for *Engine running*, then run the command again. |
| Backend keeps restarting with `password authentication failed for user "postgres"` | `DB_PASSWORD` in `.env` no longer matches the database. See below. |
| Backend stops with an error about `JWT_SECRET` | The secret in `.env` is missing, too short or still the example value. Generate a new one (step 3 above). |
| Old design still showing after an update | Rebuild with `docker compose up --build`, then hard-refresh the browser (`Ctrl+F5`). |

**Database password mismatch.** PostgreSQL only reads `DB_PASSWORD` the *first* time the database is created. If you change it in `.env` afterwards, the backend can no longer log in. Either update the database to the new password (keeps your data):

```bash
docker compose exec db psql -U postgres -c "ALTER USER postgres PASSWORD 'the-DB_PASSWORD-from-your-.env'"
docker compose restart backend
```

or start with an empty database (**deletes all classes, students and records**):

```bash
docker compose down -v
docker compose up
```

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