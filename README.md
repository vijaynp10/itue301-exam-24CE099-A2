# MediSlot – Clinic Appointment Booking System

**Course:** ITUE301 – Advanced Web Development Frameworks (Set B)  
**Institution:** CSPIT / DEPSTAR, CHARUSAT  
**Repository:** `itue301-exam-24CE099-A2`

---

## Implementation Task Checklist

- [x] **Task 1:** React Component Architecture, Routing and State *(Completed & built)*
- [x] **Task 2:** API Consumption, Lazy Loading and Measured Performance *(Completed, built & bundle sizes recorded)*
- [x] **Task 3:** Express REST API, Middleware Pipeline and JWT Authentication *(Completed & verified)*
- [x] **Task 4:** MongoDB + Mongoose Schema Design, Validation and Business Rules *(Completed & verified)*
- [x] **Task 5:** Caching, Event-Driven Asynchronous Processing and Scaling Analysis *(Completed & verified; Postman timing table ready for your 3 MISS / 3 HIT runs)*

---

## 1. Project Overview

MediSlot is a full-stack clinic appointment booking web application built to replace manual paper registers at a multi-speciality clinic. It prevents double-booking of doctor time slots, computes consultation fees (including a 20% discount for video visits), provides patients with live booking history and filters, gives doctors a lazy-loaded panel for patient flow and availability management, caches frequently read doctor lists with `node-cache`, and sends asynchronous SMS reminders using a custom Node.js `EventEmitter`.

---

## 2. Technology Stack

- **Frontend:** React, Vite, React Router DOM, Context API, CSS
- **Backend:** Node.js, Express.js, Mongoose, `jsonwebtoken`, `bcrypt`, `node-cache`, Node.js `events` (`EventEmitter`), `dotenv`, `cors`
- **Database:** MongoDB (local via MongoDB Compass / `mongod`)

---

## 3. Folder Structure

```text
itue301-exam-24CE099-A2/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppointmentCard.jsx
│   │   │   ├── NavBar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── pages/
│   │   │   ├── AdminPanel.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── BookAppointmentPage.jsx
│   │   │   ├── MyAppointmentsPage.jsx
│   │   │   └── DoctorPanel.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Doctor.js
│   │   └── Appointment.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── doctorController.js
│   │   └── appointmentController.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── doctorRoutes.js
│   │   └── appointmentRoutes.js
│   ├── middleware/
│   │   ├── requestLogger.js
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── validateAppointment.js
│   │   └── errorHandler.js
│   ├── events/
│   │   └── appointmentEvents.js
│   ├── listeners/
│   │   └── reminderListener.js
│   ├── seed/
│   │   └── seedDoctors.js
│   ├── server.js
│   ├── .env.example
│   └── package.json
└── README.md
```

---

## 4. Setup & Run Instructions

### MongoDB Setup
1. Ensure MongoDB Server is running locally on port `27017` (e.g., `mongodb://127.0.0.1:27017/medislot`).
2. Open **MongoDB Compass** and connect to `mongodb://127.0.0.1:27017` to inspect the `medislot` database collections (`User`, `Doctor`, `Appointment`).

### Environment Variables
Create `.env` files from the provided `.env.example` files (never commit `.env`):

**`backend/.env`:**
```env
MONGO_URI=mongodb://127.0.0.1:27017/medislot
JWT_SECRET=your_super_secret_jwt_key
PORT=5000
```

**`frontend/.env`:**
```env
VITE_API_URL=http://localhost:5000
```

### Backend Setup & Seed
```bash
cd backend
npm install
npm run seed
npm start
# Or: node server.js
```

### Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### Seeded Test Accounts
- **Admin Account (`role: 'admin'` — manages all doctors & views all clinic appointments at `/admin`):**
  - Email: `admin@medislot.local`
  - Password: `Admin@123`
- **Doctor Accounts (`role: 'doctor'` — each doctor manages only their own availability & patients at `/doctor`):**
  - `doctor@medislot.local` / `Doctor@123` (`Dr. Aarav Mehta` — General Physician)
  - `priya@medislot.local` / `Doctor@123` (`Dr. Priya Sharma` — Dermatologist)
  - `rohan@medislot.local` / `Doctor@123` (`Dr. Rohan Patel` — Cardiologist)
  - `kavita@medislot.local` / `Doctor@123` (`Dr. Kavita Nair` — Pediatrician)
- **Patient Account:** Register directly from the Login/Register page (`POST /api/v1/auth/register` always assigns `role: 'patient'`).

---

## 5. REST API Endpoints & Access Permissions

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a new patient (`bcrypt` hash, `role` forced to `patient`) |
| `POST` | `/api/v1/auth/login` | Public | Verify credentials and issue 1-hour JWT (`{ id, role }`) |
| `GET` | `/api/v1/doctors` | Public | List doctors with fees (`node-cache`, 60s TTL, `X-Cache: MISS/HIT`) |
| `POST` | `/api/v1/doctors` | Admin only | Onboard a new doctor (`User` with `role: 'doctor'` + linked `Doctor` profile + cache invalidation) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor (own) / Admin | Toggle `isAvailable` and invalidate `doctors:all` cache |
| `POST` | `/api/v1/appointments` | Patient only | Validate input, prevent slot clash, compute fee, save, emit event |
| `GET` | `/api/v1/appointments/my` | Patient only | List logged-in patient's appointments sorted newest first |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner only | Cancel own `booked` appointment (`403` if not owner) |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor (own patients) | Move appointment forward: `booked → checked-in → in-consultation → completed` |

*(Additional read endpoint `GET /api/v1/appointments` is exposed for Doctor Panel [own patients] and Admin Panel [all clinic appointments].)*

---

## 6. Richardson Maturity Model (Task 3)

**Level Reached: Level 2 (HTTP Verbs + Resources + Status Codes)**  
Our API models domain entities as distinct resource URIs (`/api/v1/doctors`, `/api/v1/appointments`) and uses semantic HTTP methods (`GET`, `POST`, `PATCH`) together with standard HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not reach Level 3 because responses do not include HATEOAS hypermedia links to advertise next valid transitions.

---

## 7. Lazy Loading & Bundle Size Evidence (Task 2)

| Build Stage | Main JS Bundle (`index-*.js`) | Lazy Chunk (`DoctorPanel-*.js`) |
| :--- | :--- | :--- |
| Before `React.lazy` (initial eager import) | `202.17 kB` (`gzip: 65.02 kB`) | N/A |
| After `React.lazy` + `Suspense` (final UI) | `216.14 kB` (`gzip: 69.94 kB`) | `7.36 kB` (`gzip: 2.47 kB`) *(+ `AdminPanel` `10.35 kB`)* |

**How to verify in Browser DevTools (Slow 3G):**
1. Open Chrome DevTools → **Network** tab and set throttling to **Slow 3G**.
2. Log in as a doctor and stay on `/my-appointments` or `/book` — confirm `DoctorPanel-*.js` is **not** downloaded yet.
3. Click the **Doctor Panel** link in the navbar (`/doctor`) — observe `"Loading doctor tools…"` briefly and confirm `DoctorPanel-*.js` downloads on demand in the Network tab.

---

## 8. Cache Response-Time Measurements (Task 5)

Measured in Postman for `GET /api/v1/doctors` (`X-Cache: MISS` vs `X-Cache: HIT`):

| Request # | `X-Cache: MISS` Time (ms) | `X-Cache: HIT` Time (ms) |
| :--- | :--- | :--- |
| 1 | `[Pending Postman test]` | `[Pending Postman test]` |
| 2 | `[Pending Postman test]` | `[Pending Postman test]` |
| 3 | `[Pending Postman test]` | `[Pending Postman test]` |
| **Average** | **`[Pending average] ms`** | **`[Pending average] ms`** |

**Interpretation:** `[Pending actual measurement — add one sentence comparing average HIT vs MISS latency once measured in Postman.]`

---

## 9. Scaling Analysis (Task 5)

When running 3 MediSlot backend instances behind a load balancer, in-memory `node-cache` becomes inconsistent because each instance holds its own local cache, so invalidating `doctors:all` on Instance A leaves stale availability data on Instances B and C. Similarly, an in-process `EventEmitter` only triggers listeners inside the same Node process and cannot notify other instances or recover if that process restarts, while read-then-write slot-clash checks (`findOne` followed by `create`) suffer from race conditions when two requests hit different instances simultaneously. To make the API truly stateless, replace `node-cache` with a shared **Redis** cache, replace `EventEmitter` with a distributed message broker/queue (**BullMQ/Redis** or **RabbitMQ**), and enforce slot uniqueness atomically in **MongoDB** using a partial unique compound index (`{ doctorId: 1, date: 1, timeSlot: 1 }` with `partialFilterExpression: { status: { $ne: 'cancelled' } }`) or multi-document transactions.

---

## 10. Report Screenshot Checklist (`24CE099_SetB_Report.pdf`)

1. `MyAppointmentsPage` showing `AppointmentCard`s with coloured status badges (`booked`, `cancelled`, etc.), `VIDEO` tag, and both status + visit-type filters active.
2. Postman showing `POST /api/v1/appointments` returning `201 Created` with server-computed `fee` and `appointmentNo`.
3. Postman showing `409 Conflict` when double-booking the same doctor, date, and time slot.
4. Terminal output of `npm run build` showing the separate `DoctorPanel-*.js` chunk **and** Chrome DevTools Network tab (throttled to **Slow 3G**) showing `DoctorPanel-*.js` only downloads when navigating to `/doctor`.
5. Postman response headers showing `X-Cache: MISS` on first `GET /api/v1/doctors` and `X-Cache: HIT` on the second request.
6. Backend terminal console log showing `[POST] [/api/v1/appointments] [201]` logged **before** `[REMINDER] done`.
7. MongoDB Compass showing saved documents in `medislot` (`User`, `Doctor`, `Appointment`).

