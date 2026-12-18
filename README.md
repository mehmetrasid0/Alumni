# 🎓 Alumni Tracker

A modern, containerized full-stack web application for tracking and managing university alumni. Built as a course project for **Web Programming** at Istanbul University — Management Information Systems (YBS), 3rd Year.

---

## 🚀 Key Features & Modules

- **👤 Alumni Profiles & Career Tracking**:
  - Detailed professional profiles with current company, role, industry, and skills.
  - Academic history (graduation year, department, degree, student ID).
  - LinkedIn and portfolio integration.
- **🔍 Advanced Search & Directory**:
  - Filter alumni by graduation year, department, company, or location.
  - Dynamic results with real-time client-side search.
- **🔐 Authentication, RBAC & Session Security**:
  - Signed `HttpOnly; SameSite=Lax` cookie (`alumni_session`, HMAC-SHA256) and `Authorization: Bearer <token>` authentication with PostgreSQL `pgcrypto` password verification.
  - Four-role access control (`student`, `alumni`, `coordinator`, `admin`), ownership guards (`requireOwnership`), and self-registration privilege boundaries (`/register`, `/login`, `/logout`).
- **📊 Admin Control Panel & Date Manipulation (`/admin`)**:
  - Live PostgreSQL overview KPIs, RBAC role assignment (`student` / `alumni` / `coordinator` / `admin`), full record & timestamp/deadline manipulation, and `server/logs/error.logs` security auditing.
- **🧭 Dynamic Role Navigation & User-Specific Workspaces (`/profile`)**:
  - Role-aware top navigation (`GET /api/users/navigation` + `auth-nav.js`) for `guest`, `student`, `alumni`, `coordinator`, and `admin`.
  - Protected personal workspace (`/profile`) featuring self-profile editing, own application management, skill-matched job recommendations, and founder/staff modules.
- **📧 Transactional Mailing Service (`Mailtrap Email API`)**:
  - Zero-dependency Service Layer ([`server/services/mailService.js`](./server/services/mailService.js)) integrating **Mailtrap Sandbox & Live Sending REST APIs** (`Authorization: Bearer <MAILTRAP_API_TOKEN>`) with non-blocking welcome, application status, and RBAC role-change emails plus admin diagnostics (`/api/admin/mail/status`, `/api/admin/mail/test`).

### Planned Features
- [ ] Event management for alumni reunions
- [ ] Messaging system between alumni
- [ ] Data visualization and analytics dashboard
- [x] Export alumni data (CSV/PDF) — `GET /api/exports/alumni.{csv|pdf}` and `GET /api/exports/applications.{csv|pdf}` (admin & coordinator)

---

## 🛠️ Tech Stack

| Layer | Technology | Description |
| :--- | :--- | :--- |
| **Backend** | **Node.js** + **Express.js** | High-performance RESTful API with modular route architecture. |
| **Database** | **PostgreSQL** (Relational ORDBMS) | Enterprise-grade SQL database with native JSONB support for hybrid structured and semi-structured alumni records (Selected). |
| **ORM / Client** | **Prisma** / **pg** | Next-generation schema migration, type-safety, and connection pooling (Planned). |
| **Frontend** | **HTML5** + **CSS3** + **Vanilla JS (ES6+)** | Responsive, accessible UI with real-time filtering (React + Vite planned for Phase 7). |
| **Documentation** | **Swagger UI** + **OpenAPI 3.0** | Interactive API documentation and in-browser testing portal. |
| **Containerization** | **Docker** & **Docker Compose** | Reproducible development environment with volume synchronization. |
| **Dev Tools** | **Nodemon** (legacy watch) | Auto-restart server on file changes inside Docker containers. |
| **Testing** | **Postman Collection** | Preconfigured automated test suite for all REST API endpoints. |

---

## 📌 Quick Overview & Instructor Evaluation Guide

| Verification Item | Direct Link / Resource | Description |
| :--- | :--- | :--- |
| ⭐ **This Week (W8)** | [Authentication, RBAC, Admin Panel & User-Specific Pages](#-authentication-authorization-rbac--role-specific-pages) | Signed `HttpOnly` sessions, `requireAuth`/`requireRole`/`requireOwnership`, `/admin`, `/profile`, dynamic nav |
| 🔐 **Login & Register UI** | [`http://localhost:5000/login`](http://localhost:5000/login) / [`/register`](http://localhost:5000/register) | Public signup (blocks self-admin), signed session login, and logout flow |
| 👤 **Personal Workspace** | [`http://localhost:5000/profile`](http://localhost:5000/profile) | Auth-protected personal hub: own profile editor, my applications, skill-matched jobs |
| ⚙️ **Admin Control Center** | [`http://localhost:5000/admin`](http://localhost:5000/admin) | Admin-only RBAC role assignment, record/date manipulation & `logs/error.logs` audit |
| 🏛️ **Layers & Services** | [System Architecture, Layers & Platform Services](#-system-architecture-layers--platform-services) | Full 6-layer stack breakdown & 8 domain/infrastructure services |
| 🛡️ **HTTP Middleware Suite** | [Middleware Specification](#-enterprise-http-middleware-suite--resilience-guardians) | Terminal Logger `<time> <method> <route> <res-type> <duration>`, 404/5xx Guardians & `logs/error.logs` |
| 🚫 **Generic 404 Error Page** | [`http://localhost:5000/404`](http://localhost:5000/404) | Branded responsive error screen preventing raw JSON in browser with dynamic route & reason |
| 💼 **Career Board (Jobs UI)** | [`http://localhost:5000/jobs`](http://localhost:5000/jobs) | Multi-mode job vacancies, dynamic filtering, candidate application modal & live metrics |
| 📑 **Application Ledger UI** | [`http://localhost:5000/applications`](http://localhost:5000/applications) | Candidate evaluation pipeline, resume inspection, interview progression & decisions |
| 👁️ **Live UI (Alumni)** | [`http://localhost:5000/alumni`](http://localhost:5000/alumni) | Interactive alumni search, multi-filter directory, and creation modal |
| 📢 **Announcements Portal** | [`http://localhost:5000/announcements`](http://localhost:5000/announcements) | Institutional bulletins, priority tags, and audience filters |
| 📘 **Swagger UI (Docs/Model)** | [`http://localhost:5000/api/swagger`](http://localhost:5000/api/swagger) | Interactive OpenAPI 3.0 API documentation & live testing portal |
| 🩺 **Health Check (Controller)**| [`http://localhost:5000/api/health`](http://localhost:5000/api/health) | Real-time CPU load, memory utilization, OS details, and server uptime |
| 📮 **Postman Test Suite** | [`postman/Alumni_Tracker_API.postman_collection.json`](./postman/Alumni_Tracker_API.postman_collection.json) | One-click importable Postman collection containing 14 automated API requests |
| 🏗️ **MVC Architecture** | [MVC Architecture Specification](#-mvc-architecture-model---view---controller) | Detailed technical breakdown of Model, View, and Controller layers |
| 🗄️ **Data Design Document (DDD)** | [Data Design Documentation (`DDD.md`)](./DDD.md) | Comprehensive database design: Conceptual (CDM), Logical (LDM), Physical (PDM), Data Dictionary & PostgreSQL DDL |
| 🎨 **Brand & Design System** | [Brand Identity (`brand.md`)](./brand.md) & [`design.md`](./design.md) | MIS department colors, LinkedIn/Lightcast UI blueprint (`awesome-design-md` 9-section spec) |
| 🐘 **PostgreSQL Database** | [`database/init.sql`](./database/init.sql) & [`db-init.ps1`](./db-init.ps1) | Live containerized PostgreSQL 15 (`alumni-postgres` :5432), DDL schema, GIN indexes, auto-update triggers & seed data |
| 🔄 **Database Migrations** | [`database/migrations/`](./database/migrations/) & [`db-migrate.ps1`](./db-migrate.ps1) | Version-controlled schema migrations with ledger tracking and rollback capability |
| 🌱 **Factory & Seeder Suite** | [`server/database/factories/`](./server/database/factories/) & [`db-seed.ps1`](./db-seed.ps1) | Automated mock data factories, fluent state transformations & database seeding orchestrator |
| ⚙️ **Env Variables Template** | [`env.example`](./env.example) & [`.env.example`](./.env.example) | Public template for environment variables (`.env` is securely git-ignored) |
| 📁 **File & Directory Map** | [Project Directory, Folder & File Structure](#-project-directories-folders--files-structure) | Full mapping of project files to their respective MVC roles |

---

## 📅 Weekly Development Progress Tracker (W1 — W7)

This project is developed in weekly milestones throughout the academic semester. The breakdown below details goals, completed work, affected files, and commit references based on the Git commit history:

| Week | Date Range | Focus & Deliverables | Git Commits | Status |
| :--- | :--- | :--- | :--- | :--- |
| **W1** | Sep 22 – 23, 2026 | Project Kickoff, Docker Containerization & Express Foundation | `d76cbcb`, `54eeece`, `6b9af53` | ✅ Completed |
| **W2** | Sep 23 – 29, 2026 | View Layer Foundation, Institutional UI (Home & About), Design System | `e612c51` | ✅ Completed |
| **W3** | Sep 30, 2026 | RESTful API (Users CRUD), Health Telemetry, Swagger UI, Alumni UI | `cd6b3ef` | ✅ Completed |
| **W4** | Oct 07, 2026 | MVC Architecture Formalization, File Map, Postman Test Suite & Blueprint | `88f15e5` | ✅ Completed |
| **W5** | Oct 14, 2026 | PostgreSQL Persistence, Migrations Runner, Job Postings DDL & Seeders | `e6c4160`, `f0dcf3e` | ✅ Completed |
| **W6** | Oct 21 – 28, 2026 | Decoupled M:N Career Architecture, Candidate Applications Table & Portals | `ac3b67f`, `73e7483`, `65495eb` | ✅ Completed |
| **W7** | Nov 11 – 18, 2026 | Job Domain Rules, Enterprise HTTP Middleware Suite, Error File Logging & Unified Design System | `8ba2d59`, `b47d136`, `bef6a51`, `6e253eb` | ✅ Completed |
| **W8** | **Nov 25 – Dec 02, 2026** | **Authentication (`login`/`register`/`logout`), RBAC Middleware, Admin Panel (`/admin`), Dynamic Role Nav, User Workspace (`/profile`) & Layers/Services Docs** | `2797282`–`7c82771` | 🚀 **This Week (Active)** |

---

### 📦 Week 1 (W1) — September 22–23, 2026: Project Kickoff & Infrastructure
* **Objective**: Establish the core infrastructure for the Alumni Tracker platform, configure containerization via Docker, and draft initial project documentation.
* **Commits**:
  * [`d76cbcb`](https://github.com/mehmetrasid0/Alumni/commit/d76cbcb) — *Initial commit: Add README and project documentation*
  * [`54eeece`](https://github.com/mehmetrasid0/Alumni/commit/54eeece) — *feat: add Docker Compose setup and Express server with basic routes*
  * [`6b9af53`](https://github.com/mehmetrasid0/Alumni/commit/6b9af53) — *docs: redesign README with mermaid diagrams, ER schema, and phased roadmap*
* **Accomplishments**:
  1. Initialized Git repository with clean `.gitignore` rule configurations.
  2. Configured containerization using `Dockerfile` (Node.js 18 Alpine) and `docker-compose.yml` with live volume reload.
  3. Initialized Express.js HTTP backend server with foundational utility routes (`GET /hello/:name`, `GET /sum/:number1/:number2`).
  4. Designed preliminary Entity-Relationship (ER) schema for PostgreSQL and established a multi-phased development roadmap.
* **Related Files**: `Dockerfile`, `docker-compose.yml`, `.dockerignore`, `server/server.js`, `README.md`.

---

### 🎨 Week 2 (W2) — September 23–29, 2026: View Layer & Institutional Web UI
* **Objective**: Build responsive, professional frontend views for the application landing page and institutional about page.
* **Commits**:
  * [`e612c51`](https://github.com/mehmetrasid0/Alumni/commit/e612c51) — *feat: add homepage UI and about page with developer info*
* **Accomplishments**:
  1. **Landing Page (`server/public/index.html`)**: Designed greeting hero banner, real-time platform statistics counters, feature highlight cards, and call-to-action buttons.
  2. **About Page (`server/public/about.html`)**: Authored academic project overview for Istanbul University (Management Information Systems / YBS, 3rd Year), vision, mission, and developer biography.
  3. **Global Design System (`server/public/css/style.css`)**: Built unified CSS design tokens utilizing an institutional Navy (`--navy-900`) and Gold (`--gold-400`) palette, typography scale, responsive CSS Grid/Flexbox layouts, and mobile drawer navigation.
  4. Configured static asset delivery using Express static middleware (`express.static('public')`).
* **Related Files**: `server/public/index.html`, `server/public/about.html`, `server/public/css/style.css`, `server/server.js`.

---

### ⚡ Week 3 (W3) — September 30, 2026: RESTful API, Health Telemetry, Swagger & Alumni Dashboard
* **Objective**: Implement a full-featured RESTful CRUD API for alumni management, integrate Swagger documentation, and construct an interactive client-side alumni directory.
* **Commits**:
  * [`cd6b3ef`](https://github.com/mehmetrasid0/Alumni/commit/cd6b3ef) — *feat: Swagger API docs, health endpoint, users CRUD, alumni UI*
* **Accomplishments**:
  1. **Users RESTful CRUD API**:
     * `GET /api/users` (List all alumni records)
     * `GET /api/users/:id` (Fetch single user by ID)
     * `POST /api/users` (Add new alumni record with email uniqueness validation)
     * `PUT /api/users/:id` (Full record update with mandatory field enforcement)
     * `PATCH /api/users/:id` (Partial field update preserving entity identity)
     * `DELETE /api/users/:id` (Remove record from data store)
  2. **Multipart & Form Parsing**: Integrated `multer` middleware alongside standard body parsers to support `application/json`, `multipart/form-data`, and `application/x-www-form-urlencoded`.
  3. **System Telemetry & Health Check (`GET /api/health`)**: Built comprehensive hardware telemetry endpoint reporting per-core CPU load, system and process RAM usage, operating system details, and uptime with health status classification (`healthy`, `warning`, `critical`).
  4. **Swagger UI Portal (`/api/swagger`)**: Integrated OpenAPI 3.0 specification (`swagger.js`) providing browser-based interactive API testing with "Try it out" capability.
  5. **Interactive Alumni Dashboard (`server/public/alumni.html`)**:
     * Real-time client-side search across names, companies, roles, and emails.
     * Reactive dropdown filtering by academic department and graduation year.
     * Dynamic DOM card rendering engine with automated avatar initials generation.
     * Asynchronous modal dialog for adding new alumni records using `fetch()`.
     * Instant toast notification feedback system.
* **Related Files**: `server/server.js`, `server/swagger.js`, `server/public/alumni.html`, `server/public/css/style.css`, `server/package.json`.

---

### 🚀 Week 4 (W4) — October 07, 2026: MVC Architecture Formalization & Postman Test Suite
* **Objective**: Formalize the **Model-View-Controller (MVC)** architectural pattern, document directory/folder/file responsibilities, produce end-to-end request lifecycle diagrams, build a standardized Postman API test suite, and organize the repository layout.
* **Focus**: Architectural Integrity, Layer Separation (MVC), Test Automation & Clean Project Template
* **Accomplishments**:
  1. **Comprehensive MVC Architecture Implementation & Documentation**:
     * **Model Layer (`server/models/User.js` & `server/swagger.js`)**: Built standalone in-memory `User` Model class with full CRUD methods (`findAll`, `findById`, `findByEmail`, `create`, `update`, `delete`, `count`, `reset`) and business validation rules without requiring an external database connection.
     * **Controller Layer (`server/controllers/`)**: Built two specialized controllers:
       * `UserController.js`: Web view and form lifecycle controller (`home`, `about`, `index`, `show`, `store`, `update`, `destroy`).
       * `ApiUserController.js`: RESTful JSON API controller (`getAll`, `getById`, `create`, `update`, `patch`, `delete`).
     * **Routing Layer (`server/routes/`)**: Modularized Express routing:
       * `userRoutes.js`: Web client routes mapped to `UserController`.
       * `apiUserRoutes.js`: RESTful API routes mounted at `/api/users` mapped to `ApiUserController`.
     * **View Layer (`server/public/`)**: Documented client presentation assets (`index.html`, `about.html`, `alumni.html`), design system tokens (`css/style.css`), and Swagger UI.
     * **Swagger Specification (`server/swagger.js`)**: Updated OpenAPI 3.0 specification to 100% English, fully covering all RESTful API endpoints and web user form handlers.
  2. **Directory, Folder & File Architecture Map**:
     * Mapped every file in the repository to its architectural role (`[Model]`, `[View]`, `[Controller]`, `[Routing]`, `[DevOps]`, `[Config]`, `[Testing]`) and formulated an exhaustive Component Responsibility Matrix.
  3. **Mermaid Flow & Sequence Diagrams**:
     * High-level MVC interaction diagram illustrating decoupled layer communications.
     * 10-step sequence diagram tracing user submission in the View $\rightarrow$ `ApiUserController` $\rightarrow$ `User` Model $\rightarrow$ HTTP response $\rightarrow$ DOM update in the View.
  4. **Postman API Test Collection**:
     * Authored and exported [`postman/Alumni_Tracker_API.postman_collection.json`](./postman/Alumni_Tracker_API.postman_collection.json) containing 14 ready-to-execute automated requests covering CRUD, Health Telemetry, Utilities, and Web Pages.
  5. **Modular MVC Project Template**:
     * Integrated dedicated `models/`, `controllers/`, and `routes/` directories into the codebase, migrating route handlers from monolithic `server.js` while maintaining full application stability.
* **Related Files**: `server/models/User.js`, `server/controllers/UserController.js`, `server/controllers/ApiUserController.js`, `server/routes/userRoutes.js`, `server/routes/apiUserRoutes.js`, `postman/Alumni_Tracker_API.postman_collection.json`.

---

### 🗄️ Week 5 (W5) — October 14, 2026: PostgreSQL Database Integration, Migrations & Job Postings
* **Objective**: Transition from in-memory prototyping to persistent relational data storage using containerized **PostgreSQL 15**, implement database migrations runner with schema ledger, design the Data Design Document (`DDD.md`), and construct the `job_postings` table.
* **Focus**: Data Design (CDM/LDM/PDM), Migration Ledger, GIN Indexes, Factories & Seeders
* **Accomplishments**:
  1. **Comprehensive Data Design Documentation (`DDD.md`)**:
     * Authored comprehensive database design encompassing Conceptual Data Model (CDM), Logical 3NF Data Model (LDM), Physical Data Model (PDM), and column-by-column Data Dictionary.
     * Established relational baseline: 1:1 (`users` <-> `alumni_profiles`), 1:N (`users` <-> `announcements`), and preparatory schema for career vacancies.
  2. **Containerized PostgreSQL 15 Infrastructure**:
     * Integrated `alumni-postgres` container running PostgreSQL 15 Alpine on port 5432 with persistent Docker volume storage and healthchecks.
     * Engineered robust Node.js connection pooling via `pg` (`server/db.js`) supporting automated reconnection, retry backoff, and graceful shutdown.
  3. **Version-Controlled Database Migrations**:
     * Built custom migration runner (`server/database/migrate.js`) with ledger table `schema_migrations`.
     * Added `001_create_initial_schema.sql` and `002_create_job_postings_table.sql`.
     * Created CLI scripts `db-migrate.ps1` and `db-migrate.bat` for one-click cross-platform execution.
  4. **Job Postings Entity & Direct/Nested Routing**:
     * Implemented PostgreSQL-backed `JobPosting.js` Model with multi-criteria filtering, views impression counters, and dual DTO serialization.
     * Built dual controllers (`JobController.js` for SSR web views and `ApiJobController.js` for REST API endpoints).
     * Configured dual routing modules (`jobRoutes.js` and `apiJobRoutes.js`).
  5. **Factory & Master Seeder Pipeline**:
     * Engineered `JobPostingFactory.js` and `JobPostingSeeder.js` integrated into `DatabaseSeeder.js` (`--clean` wipe, core anchors, dynamic factory records).
* **Related Files**: `DDD.md`, `database/init.sql`, `database/migrations/`, `server/db.js`, `server/database/migrate.js`, `server/models/JobPosting.js`, `server/controllers/JobController.js`, `server/controllers/ApiJobController.js`, `server/routes/jobRoutes.js`, `server/routes/apiJobRoutes.js`, `server/database/factories/JobPostingFactory.js`, `server/database/seeders/JobPostingSeeder.js`.

---

### 💼 Week 6 (W6) — October 21, 2026 (THIS WEEK / CURRENT WEEK ⭐)
* **Objective**: Decouple `job_postings` from direct user coupling to implement a pure **Many-to-Many (M:N)** career engagement architecture resolved through the associative **`applications`** entity (`User 1--N Application N--1 JobPosting`), build full dual CRUD controllers/routes, create rich responsive web portals for Career Board and Candidate Applications, and synchronize `DDD.md` and database schemas.
* **Focus**: Pure Many-to-Many Architecture, Candidate Application Ledger, Dual Routing Matrix, Live Interactive Portals & Full Database Synchronization
* **This Week's Accomplishments (Instructor Evaluation Checklist)**:
  1. **Pure Many-to-Many (M:N) Architectural Refactoring**:
     * Audited entity relationships in `DDD.md` and database schemas: eliminated direct `poster_id` foreign key coupling from `job_postings`.
     * Established that Alumni (`users`) interact with Career Vacancies (`job_postings`) exclusively through candidate submissions mediated by the associative **`applications`** entity.
     * Synchronized Conceptual Data Model (CDM), Logical Data Model (LDM), Data Dictionary, DDL, and Routing Matrix across `DDD.md` and `database/init.sql`.
  2. **Database Migration `003_create_applications_table.sql`**:
     * Authored versioned migration creating the `applications` associative table with foreign keys `job_id REFERENCES job_postings(id) ON DELETE CASCADE` and `applicant_id REFERENCES users(id) ON DELETE CASCADE`.
     * Added unique candidate constraint `uq_applications_job_applicant UNIQUE(job_id, applicant_id)` preventing duplicate submissions for the same opening.
     * Enforced status lifecycle constraints (`submitted`, `reviewing`, `shortlisted`, `interview`, `offered`, `rejected`, `withdrawn`).
     * Created optimized composite and B-tree indexes (`idx_applications_job_status`, `idx_applications_applicant_status`, `idx_applications_applied_at`).
  3. **Application Model & Factory/Seeder Pipeline**:
     * Built `server/models/Application.js` with rich relational joins (`job_postings`, `users`, `alumni_profiles`) and multi-criteria filtering (`jobId`, `applicantId`, `status`, `search`).
     * Created `ApplicationFactory.js` and `ApplicationSeeder.js` with dynamic candidate states, cover letter synthesis, and resume URL generation.
     * Updated `DatabaseSeeder.js` to seed 17 users, 10 announcements, 8 job postings, and 9 candidate applications.
  4. **Dual Routing Matrix (Direct & Sub-resource Relational Scoping)**:
     * **Direct Routes**:
       * `GET /api/applications`, `POST /api/applications`, `GET /api/applications/:id`, `PATCH /api/applications/:id/status`, `DELETE /api/applications/:id`.
       * `GET /api/jobs`, `POST /api/jobs`, `GET /api/jobs/:id`, `PUT /api/jobs/:id`, `DELETE /api/jobs/:id`.
     * **Nested Sub-resource Routes**:
       * `GET /api/jobs/:jobId/applications` (All candidates for a specific job).
       * `GET /api/users/:userId/applications` (All job applications submitted by an alumnus).
  5. **Interactive Live Frontend Portals (Career Board & Application Ledger)**:
     * **Career Board (`/jobs` $\rightarrow$ `server/public/jobs.html`)**:
       * Modern job vacancy grid with real-time keyword search, work mode badges (Remote, Hybrid, On-site), salary display, and competency tags.
       * Responsive modal to publish new job openings and direct "Apply Now" modal linking authenticated alumni to vacancies.
     * **Candidate Application Ledger (`/applications` $\rightarrow$ `server/public/applications.html`)**:
       * Pipeline metrics bar (Total Applications, In Review, Shortlisted/Interview, Offers Extended).
       * Candidate cards displaying applicant academic background, cover letter excerpt, and interactive status selector.
       * Review modal with resume document inspection and status transitions.
* **Evaluation Reference Links**:
  * 🗄️ **Data Design Document**: [Data Design Documentation (`DDD.md`)](./DDD.md)
  * 💼 **Live Career Board**: [`http://localhost:5000/jobs`](http://localhost:5000/jobs)
  * 📑 **Live Application Ledger**: [`http://localhost:5000/applications`](http://localhost:5000/applications)
  * 👁️ **Live Alumni Directory**: [`http://localhost:5000/alumni`](http://localhost:5000/alumni)
  * 📢 **Live Announcements**: [`http://localhost:5000/announcements`](http://localhost:5000/announcements)
  * 📘 **Swagger UI**: [`http://localhost:5000/api/swagger`](http://localhost:5000/api/swagger)

---

### 🛡️ Week 7 (W7) — November 11, 2026: Job Domain Rules, Enterprise Middleware Suite & Error Guardians (THIS WEEK / CURRENT WEEK ⭐)
* **Objective**: Refine Job Posting business domain constraints (120 char title, optional location/description, minimum wage multiplier, recruitment process duration), build an enterprise HTTP Middleware pipeline (Terminal Logger, persistent disk error logger, 404 & 5xx Guardians), and create a branded Generic 404 Error View with in-site error modal.
* **Focus**: Domain Integrity, Terminal HTTP Telemetry, Persistent Audit Logging, Error Guardians, and Graceful User Error Experience.
* **This Week's Accomplishments (Instructor Evaluation Checklist)**:
  1. **Job Posting Business Domain Rules Modernization**:
     * Enforced `title` as required with a strict maximum limit of 120 characters (`VARCHAR(120)`, `CHECK (char_length(TRIM(title)) >= 3 AND char_length(title) <= 120)`).
     * Mandated `company_name` as required (`VARCHAR(150)`).
     * Made `location` (city) and `description` optional (`NULL` allowed) to accommodate remote roles and quick vacancy postings.
     * Added `min_wage_multiplier` (`NUMERIC(4,2)`): Represents average minimum wage multiplier allocated for the position (e.g. `2.50x Asgari Ücret`).
     * Added `process_duration` (`VARCHAR(100)`): Communicates estimated recruitment and interview turnaround time (e.g. *"2-3 hafta"*, *"1 ay"*).
     * Synchronized live PostgreSQL schema, `database/init.sql`, migrations `002_create_job_postings_table`, Model `JobPosting.js`, and controllers.
  2. **Terminal HTTP Logger Middleware (`server/middleware/logger.js`)**:
     * Intercepts all incoming requests and outputs structured execution metrics on response finish (`res.on('finish')`).
     * Standardized output format: `<time> <method> <route> <res-type> <duration>` (e.g. `10:20:30 POST /user 201 18ms`).
  3. **Persistent Error Logging to Disk (`server/logs/error.logs`)**:
     * Automatically intercepts all HTTP `4xx` (Client / Not Found) and `5xx` (Server Error) responses.
     * Appends full diagnostic records to `server/logs/error.logs` including timestamp, HTTP method, route, status code, duration, client IP, error reason, and stack traces for post-mortem debugging.
  4. **404 Guardian Middleware (`server/middleware/notFoundGuardian.js`)**:
     * Catches unhandled and erroneous routes before they fail.
     * **API Requests (`/api/*` or `Accept: application/json`)**: Returns structured JSON with explicit diagnostic `reason`.
     * **Web Browser Requests**: Prevents displaying raw JSON or blank pages in the browser by redirecting invalid requests to `/404?route=...&reason=...`.
  5. **5xx Server Error Guardian Middleware (`server/middleware/serverErrorGuardian.js`)**:
     * Catches unhandled exceptions, database connection errors, and runtime failures.
     * Logs complete stack trace to terminal and persistent error file.
     * Returns JSON with actionable reason for API clients; redirects web users or opens an in-site modal notification.
  6. **Branded Generic 404 Error Page (`server/public/404.html`) & In-Site Error Modal (`server/public/index.html`)**:
     * Created independent, responsive Generic 404 page styled with Istanbul University YBS design tokens, displaying active route, diagnostic reason box, and navigation recovery shortcuts.
     * Mounted dedicated `/404` route in `server/routes/userRoutes.js` serving `404.html` with real `HTTP 404 Not Found` status.
     * Embedded in-site Error Guardian modal in `server/public/index.html` to allow users to view error reasons without losing their place on the platform.
* **Evaluation Reference Links**:
  * 🗄️ **Data Design Document (DDD)**: [DDD.md — Section 5.4 & 6.4](./DDD.md#-comprehensive-data-dictionary-veri-sözlüğü)
  * 🚫 **Live Generic 404 Page**: [`http://localhost:5000/404`](http://localhost:5000/404)
  * 🧪 **API 404 Test**: [`http://localhost:5000/api/nonexistent-test`](http://localhost:5000/api/nonexistent-test)
  * 📁 **Persistent Error Log**: [`server/logs/error.logs`](./server/logs/error.logs)
  * 💼 **Live Career Board**: [`http://localhost:5000/jobs`](http://localhost:5000/jobs)

---

## 🏛️ System Architecture, Layers & Platform Services

The **Alumni Tracker** backend and presentation stack follow a strict **6-layer modular MVC architecture** backed by containerized PostgreSQL 15 and Docker Compose orchestration.

```mermaid
graph TD
    Client(["🌐 Browser / Swagger / API Client"]) --> L1["1. Middleware & Security Layer<br/>logger.js • authSession.js • authMiddleware.js"]
    L1 -->|401 / 403 / 404 / 5xx| Guardians["Error Guardians & Ledger<br/>notFoundGuardian • serverErrorGuardian • logs/error.logs"]
    L1 -->|Authorized HTTP Request| L2["2. Routing Layer (server/routes/)<br/>9 Web & REST Routers (Direct + Nested mergeParams)"]
    L2 --> L3["3. Presentation / View Layer (server/public/)<br/>HTML5 • CSS3 (style.css) • auth-nav.js • Swagger UI"]
    L2 --> L4["4. Controller Layer (server/controllers/)<br/>4 Web SSR + 4 REST API Controllers + AdminController"]
    L4 --> L5["5. Model / DAO Layer (server/models/)<br/>User • Announcement • JobPosting • Application (pgcrypto + SQL)"]
    L5 --> L6[("6. Persistence & Provisioning Layer<br/>PostgreSQL 15 (db.js pg.Pool) • Migrations • Seeders")]
```

### 🧱 Application Architectural Layers

| Layer | Directory / Entry Point | Responsibility & Key Contracts |
| :--- | :--- | :--- |
| **1. Presentation / View Layer** | [`server/public/`](./server/public/) + SSR views in Web Controllers | Serves Clubhouse + MIS 2021 responsive UIs (`index.html`, `alumni.html`, `jobs.html`, `applications.html`, `announcements.html`, `login.html`, `register.html`, `profile.html`, `admin.html`, `404.html`), shared tokens ([`css/style.css`](./server/public/css/style.css)), role-aware navbar script ([`js/auth-nav.js`](./server/public/js/auth-nav.js)), and interactive Swagger UI (`/api/swagger`). |
| **2. Middleware & Security Layer** | [`server/middleware/`](./server/middleware/) | Ordered request pipeline: live terminal telemetry & 4xx/5xx disk logging (`logger.js`), signed `HttpOnly` cookie & Bearer token verification (`authSession.js`), RBAC & ownership guards (`requireAuth`, `requireRole`, `requireAdmin`, `requireStaff`, `requireOwnership`, `preventRoleEscalation` in `authMiddleware.js`), plus `notFoundGuardian.js` and `serverErrorGuardian.js`. |
| **3. Routing Layer** | [`server/routes/`](./server/routes/) | 9 modular Express routers separating headless JSON endpoints (`/api/users`, `/api/announcements`, `/api/jobs`, `/api/applications`, `/api/admin/*`) from browser presentation routes (`/`, `/login`, `/register`, `/logout`, `/profile`, `/admin`, `/users`, `/jobs`, `/announcements`, `/applications`), including nested sub-resource mounting (`mergeParams: true`). |
| **4. Controller Layer** | [`server/controllers/`](./server/controllers/) | 9 domain controllers: 4 headless REST JSON controllers (`ApiUserController`, `ApiAnnouncementController`, `ApiJobController`, `ApiApplicationController`), 4 browser view/form lifecycle controllers (`UserController`, `AnnouncementController`, `JobController`, `ApplicationController`), and `AdminController`. |
| **5. Service Layer** | [`server/services/`](./server/services/) | External provider & cross-cutting business services decoupled from controllers — currently powered by **Mailtrap Email API** ([`mailService.js`](./server/services/mailService.js)) for transactional notifications (`logs/mail.logs` audit fallback when unconfigured). |
| **6. Model / DAO & Contract Layer** | [`server/models/`](./server/models/) & [`server/swagger.js`](./server/swagger.js) | PostgreSQL-backed Data Access Objects (`User.js`, `Announcement.js`, `JobPosting.js`, `Application.js`) executing parameterized SQL (`$1..$N`), atomic transactions (`BEGIN`/`COMMIT`), `pgcrypto` password verification (`verifyCredentials`), GIN JSONB queries, and OpenAPI 3.0 schemas. |
| **7. Data Persistence & Provisioning Layer** | [`server/db.js`](./server/db.js), [`database/`](./database/), [`server/database/`](./server/database/) | Manages PostgreSQL 15 connection pooling (`pg.Pool`), SQL/JS schema migrations (`migrate.js`, `001`–`003`), mock data factories (`UserFactory`, `AlumniProfileFactory`, `AnnouncementFactory`, `JobPostingFactory`, `ApplicationFactory`), and seed orchestrators (`DatabaseSeeder.js`). |

---

### ⚙️ Platform & Infrastructure Services ("Our Services")

| Service | Implementing Components | Exposed Endpoints & Capabilities |
| :--- | :--- | :--- |
| **1. Authentication, Session & RBAC Service** | `authSession.js`, `authMiddleware.js`, `ApiUserController`, `login.html`, `register.html` | Self-registration (`POST /api/users/register`, blocks self-`admin`), `pgcrypto` credential login (`POST /api/users/login`), HMAC-SHA256 `alumni_session` cookie + Bearer tokens, logout (`POST /api/users/logout`, `GET /logout`), session hydration (`GET /api/users/me`), and role-based dynamic menus (`GET /api/users/navigation`). |
| **2. Alumni Directory & Profile Service** | `User.js`, `ApiUserController`, `UserController`, `alumni.html`, `profile.html` | Transactional `users` + `alumni_profiles` CRUD, multi-filter directory search (`GET /api/users`), owner/admin-scoped profile editing (`PUT`/`PATCH /api/users/:id`), and auth-protected Personal Workspace (`/profile`, `/me`). |
| **3. Campus Announcements Service** | `Announcement.js`, `ApiAnnouncementController`, `AnnouncementController`, `announcements.html` | Bulletin lifecycle (`draft`, `published`, `archived`), priority/pinned sorting, staff-only draft visibility, and author-ownership checks for `coordinator` edits (`POST`/`PUT`/`PATCH`/`DELETE /api/announcements`). |
| **4. Career Board & Vacancy Service** | `JobPosting.js`, `ApiJobController`, `JobController`, `jobs.html` | Active vacancy listing with work-mode (`Remote`, `Hybrid`, `On-site`), seniority, GIN skill-tag containment, `minWageMultiplier` & `processDuration` metadata, staff publishing, and impression counters. |
| **5. Candidate Applications & Matching Service** | `Application.js`, `ApiApplicationController`, `ApplicationController`, `applications.html`, `profile.html` | Decoupled M:N candidate workflow (`JobPosting <-> Application <-> User`), duplicate submission guard (`uq_applications_job_applicant`), `alumni` self-scoping & withdrawal (`DELETE`), recruiter status/notes review (`PUT`/`PATCH`), and skill/department job matching in `/profile`. |
| **6. Admin Governance & Audit Service** | `AdminController.js`, `adminRoutes.js`, `admin.html` | Restricted to `admin` (`requireAuth + requireAdmin`): aggregate platform KPIs (`GET /api/admin/overview`), dynamic RBAC role assignment (`PATCH /api/admin/users/:id/role`), timestamp/deadline manipulation across core entities (`PATCH /api/admin/dates/:resource/:id`), and live security error log review (`GET /api/admin/logs`). |
| **7. Observability, Diagnostics & Recovery Service** | `logger.js`, `notFoundGuardian.js`, `serverErrorGuardian.js`, `server.js`, `swagger.js`, `404.html` | Live stdout HTTP telemetry, automatic `4xx`/`5xx` disk persistence (`server/logs/error.logs`), branded `/404` and homepage error recovery modals, real-time OS/CPU/RAM health check (`GET /api/health`), and interactive OpenAPI UI (`/api/swagger`). |
| **8. Containerized Runtime Services (`docker-compose.yml`)** | `Dockerfile`, `docker-compose.yml`, `docker-start.ps1`, `db-migrate.ps1`, `db-seed.ps1` | Two orchestrated Docker services: **`alumni`** (Node.js + Express + `nodemon` hot-reload server on port `5000`) and **`db` / `alumni-postgres`** (PostgreSQL 15 Alpine with `pg_isready` healthcheck and persistent `postgres_data` volume on port `5432`). |
| **9. Mailing & Notification Service (`Mailtrap API`)** | [`server/services/mailService.js`](./server/services/mailService.js), [`verificationService.js`](./server/services/verificationService.js) | Transactional email dispatch via **Mailtrap Email API** (6-digit registration OTP, password reset OTP, welcome, status & RBAC emails, admin composer & logs). |
| **10. Media & Upload Service (`Cloudinary API`)** | [`server/services/cloudinaryService.js`](./server/services/cloudinaryService.js), `ApiIntegrationController`, `profile.html` | SHA-1 signed **Cloudinary Upload API** for profile avatars (face-crop URL) and CV PDFs (`POST /api/integrations/media/upload`) with safe local `/uploads/` fallback. |
| **11. Developer Profile Enrichment (`GitHub REST API`)** | [`server/services/githubService.js`](./server/services/githubService.js), `ApiIntegrationController`, `profile.html` | Queries **GitHub REST API v3** (`GET /api/integrations/github/:username`, `POST /api/integrations/github/sync`) to import repositories, stars, and programming languages into alumni `skills`. |
| **12. Geocoding & Alumni Map (`OpenStreetMap Nominatim`)** | [`server/services/geocodingService.js`](./server/services/geocodingService.js), `ApiIntegrationController`, [`map.html`](./server/public/map.html) | Resolves alumni cities and job locations via **Nominatim API** (`GET /api/integrations/geocode`, `GET /api/integrations/map-data`) powering the interactive Leaflet map (`/map`). |

#### 📧 Mailing & Notification Service — Mailtrap API Provider (`server/services/mailService.js`)

Outbound transactional emails run through a dedicated zero-dependency **Service Layer** ([`server/services/mailService.js`](./server/services/mailService.js)) backed by the **[Mailtrap Email API](https://docs.mailtrap.io/api-docs)** over HTTPS (`Authorization: Bearer <MAILTRAP_API_TOKEN>`):

```mermaid
flowchart LR
    CTRL["Controllers<br/>ApiUser • ApiApplication • AdminController"] -->|Async Non-Blocking Event| MAIL["Service Layer<br/>server/services/mailService.js"]
    MAIL -->|MAILTRAP_MODE=sandbox| SANDBOX["Mailtrap Sandbox API<br/>POST https://sandbox.api.mailtrap.io/api/send/{inbox_id}"]
    MAIL -->|MAILTRAP_MODE=live| LIVE["Mailtrap Live Sending API<br/>POST https://send.api.mailtrap.io/api/send"]
    MAIL -.->|Audit & Unconfigured Fallback| LOG["server/logs/mail.logs"]
```

| Trigger Source | Method | Recipient | Email Template / Purpose |
| :--- | :--- | :--- | :--- |
| **`POST /api/users/register/send-code`** (`ApiUserController`) | `sendVerificationCodeEmail(email, code, name)` | Prospective User | 6-digit single-use OTP (10 min TTL in `email_verifications`) required to complete signup. |
| **`POST /api/users/forgot-password`** (`ApiUserController`) | `sendPasswordResetEmail(email, code, name)` | Any Registered User | 6-digit single-use password reset OTP (`password_reset` scope, 10 min TTL) + `/forgot-password` link. |
| **`POST /api/users/register`** (`ApiUserController`) | `sendWelcomeEmail(user)` | Newly Registered User | Welcome email & assigned role confirmation (`student` / `alumni`) after OTP verified. |
| **`PUT`/`PATCH /api/applications/:id`** (`ApiApplicationController`) | `sendApplicationStatusEmail(app)` | Applicant (`applicantEmail`) | Recruitment stage notification (`under_review`, `interview`, `accepted`, `rejected`) + notes. |
| **`PATCH /api/admin/users/:id/role`** (`AdminController`) | `sendRoleChangeEmail(user, role)` | Target Account | RBAC role assignment/promotion audit notice. |
| **`POST /api/admin/mail/test`** (`AdminController`) | `sendMail(...)` | Admin / Specified `to` | Admin-only live Mailtrap connectivity & delivery test. |

* **Environment Variables (`.env` / `docker-compose.yml`):**
  * `MAILTRAP_MODE`: `sandbox` (Email Testing API, default) or `live` (Production Sending API)
  * `MAILTRAP_API_TOKEN`: Mailtrap API Bearer token
  * `MAILTRAP_INBOX_ID`: Sandbox inbox ID (required when `MAILTRAP_MODE=sandbox`)
  * `MAIL_FROM_EMAIL` / `MAIL_FROM_NAME`: Sender identity (`noreply@alumni.istanbul.edu.tr` / `Alumni Tracker — İÜ YBS`)

---

## 🏗️ MVC Architecture (Model - View - Controller)

The **Alumni Tracker** application implements the **Model-View-Controller (MVC)** pattern across all 4 PostgreSQL-backed domain entities (`User`, `Announcement`, `JobPosting`, `Application`) and administrative governance workflows.

> 📘 **Data Design Documentation (DDD):** For the complete database design specification—including **Conceptual Data Model (CDM)**, **Logical 3NF Normalization (LDM)**, **Comprehensive Data Dictionary**, **PostgreSQL DDL & GIN Indexing**, and **RBAC Security Matrix**—consult [**Data Design Documentation (`DDD.md`)**](./DDD.md).

```mermaid
graph TD
    subgraph VIEW_LAYER ["👁️ VIEW LAYER (server/public/)"]
        V_Public["Public Views<br/>index.html • about.html • alumni.html • jobs.html • announcements.html"]
        V_Auth["Auth & Protected Workspaces<br/>login.html • register.html • profile.html • admin.html • 404.html"]
        V_Assets["Shared Assets & API Docs<br/>css/style.css • js/auth-nav.js • Swagger UI (/api/swagger)"]
    end

    subgraph CONTROLLER_LAYER ["🎮 CONTROLLER & MIDDLEWARE LAYER"]
        C_Middleware["Middleware Pipeline<br/>logger • authSession • authMiddleware • multer • Guardians"]
        C_WebCtrl["Web Controllers<br/>User • Announcement • Job • Application"]
        C_ApiCtrl["REST API Controllers<br/>ApiUser • ApiAnnouncement • ApiJob • ApiApplication"]
        C_AdminCtrl["AdminController + Diagnostics<br/>/api/admin/* • /api/health"]
    end

    subgraph MODEL_LAYER ["🧠 MODEL / DAO LAYER (server/models/)"]
        M_PG["PostgreSQL Models via pg.Pool<br/>User.js • Announcement.js • JobPosting.js • Application.js"]
        M_Security["RBAC & Credential Rules<br/>pgcrypto crypt() • Role CHECK • Unique Constraints"]
        M_Swagger["OpenAPI 3.0 Schemas (swagger.js)"]
        M_DB[("PostgreSQL 15 Container<br/>(alumni-postgres :5432)")]
    end

    User(["👤 End User / API Client"]) -->|HTTP Requests| C_Middleware
    C_Middleware --> C_WebCtrl
    C_Middleware --> C_ApiCtrl
    C_Middleware --> C_AdminCtrl

    C_ApiCtrl -->|Parameterized SQL| M_PG
    C_WebCtrl -->|Parameterized SQL| M_PG
    C_AdminCtrl -->|Governance & Date SQL| M_PG
    M_PG <-->|pg.Pool Queries| M_DB
    M_PG -.-> M_Security
    C_ApiCtrl -.-> M_Swagger

    C_ApiCtrl -->|JSON (200, 201, 400, 401, 403, 404, 409)| VIEW_LAYER
    C_WebCtrl -->|HTML Pages & Redirects| VIEW_LAYER
    VIEW_LAYER -->|Role-Aware UI & Feedback| User
```

---

### 🧠 1. Model Layer (PostgreSQL Data Access & Schema Contracts)
All domain models under [`server/models/`](./server/models/) persist directly to **PostgreSQL 15** via connection pool [`server/db.js`](./server/db.js) using parameterized SQL placeholders (`$1..$N`):

* **1. User Model (`server/models/User.js`):**
  * Bridges `users` and `alumni_profiles` (`1:1`) with atomic transactions (`BEGIN`/`COMMIT`), `pgcrypto` password hashing/verification (`verifyCredentials`), dual UUID/studentId lookups, and credential stripping (`formatUser` omits `password_hash`).
  * Methods: `findAll(filters)`, `findById(id)`, `findByEmail(email)`, `verifyCredentials(email, password)`, `create(userData)`, `update(id, updateData, isPartial)`, `delete(id)`, `count()`.
* **2. Announcement Model (`server/models/Announcement.js`):**
  * Joins `announcements` with author records (`users`/`alumni_profiles`), sorting pinned items first and supporting keyword, category, priority, and status (`published`, `draft`, `archived`) filtering.
* **3. JobPosting Model (`server/models/JobPosting.js`):**
  * Manages `job_postings` with title length (`<= 120` chars), `min_wage_multiplier`, `process_duration`, GIN JSONB skill containment filtering, and impression counting (`incrementViews`).
* **4. Application Model (`server/models/Application.js`):**
  * Implements the decoupled `M:N` join entity (`applications`) linking `users` and `job_postings` with duplicate prevention (`findByJobAndApplicant`, `409 Conflict`) and multi-table candidate enrichment.
* **Schema Definition & Data Contracts (`server/swagger.js`):**
  * OpenAPI 3.0 schemas for `User`, `Announcement`, `JobPosting`, `Application`, input payloads, and standardized response wrappers.

---

### 👁️ 2. View Layer (User Interface & Presentation)
The **View** is responsible for presenting data to the user, capturing user interactions, and rendering visual feedback.

* **Current Implementation (`server/public/`)**:
  * **`index.html` (Landing View)**: Brand hero section, quick navigation, key university information, and platform statistics overview.
  * **`about.html` (Informational View)**: Project motivation, academic department curriculum context (Istanbul University YBS), and development background.
  * **`alumni.html` (Dynamic Alumni Directory View)**:
    * **Reactive Search & Filtering**: Real-time client-side search across names, emails, companies, and roles, alongside department and graduation year select filters.
    * **Card Generator Engine**: Dynamic DOM generation converting user objects into styled card components with initials avatars and metadata tags.
    * **Modal Dialog & Form Handling**: Intercepts user inputs, formats JSON payloads, and communicates asynchronously with backend endpoints via `fetch()`.
    * **Toast Notification System**: Real-time feedback alerts for successful operations or HTTP errors.
  * **`announcements.html` (Announcement Management Dashboard & Interface)**:
    * **KPI Summary Cards**: Real-time counters for Total Announcements, Published Notices, Urgent/High Priority, and Drafts.
    * **Multi-Facet Controls**: Live search filtering by title, content, or author; category filter pills (All, Event, Career, Academic, Networking, General); publication status filter pills (All, Published, Draft, Archived).
    * **Management Table & Actions**: Comprehensive grid displaying notice title, excerpt, category badge, color-coded priority pill, status tag, audience, author, and date.
    * **Direct Action Buttons**: In-line "View" (`/announcements/:id`), "Edit" (`/announcements/:id/edit`), and "Delete" with browser confirmation.
    * **Creation & Edit Modal**: Embedded responsive modal form enabling seamless in-page authoring and updates.
  * **`jobs.html` & `applications.html` (Career Board & Application Pipeline)**: Multi-mode job grid (`Remote`, `Hybrid`, `On-site`), role-aware apply/review actions, and candidate status workflows.
  * **`login.html` & `register.html` (Authentication Views)**: Public sign-in/sign-up UIs with demo quick-fill and `pgcrypto`/cookie session issuance.
  * **`profile.html` & `admin.html` (Protected Role Workspaces)**: Personal Hub (`/profile`) with self-editing, own application withdrawal, and skill-matched jobs; Admin Center (`/admin`) with RBAC role assignment, date/deadline manipulation, and `error.logs` auditing.
  * **`js/auth-nav.js` (Dynamic Role Navigation Client)**: Queries `/api/users/navigation`, renders role-scoped menus (`guest`, `student`, `alumni`, `coordinator`, `admin`), dispatches `auth:ready`, and binds logout.
  * **Dedicated Server-Rendered HTML Views (`server/controllers/`)**:
    * `create()`: Dedicated HTML registration/authoring forms (`/users/create`, `/announcements/create`, `/jobs/create`).
    * `show()`: Owner/admin-aware profile & detail cards (`/users/:id`, `/announcements/:id`, `/jobs/:id`, `/applications/:id`).
    * `edit()`: Pre-populated HTML editing form views (`/users/:id/edit`, `/announcements/:id/edit`, `/jobs/:id/edit`).
  * **`css/style.css` (Visual Design System)**:
    * CSS Custom Properties implementing the Clubhouse + MIS 2021 palette (`--espresso`, `--paper`, `--mis-yellow`, `--mis-green`, `--mis-blue`, typography, elevation shadows, transitions).
    * Responsive CSS Grid and Flexbox layouts supporting desktop, tablet, and mobile breakpoints.
  * **Swagger UI View (`/api/swagger`)**:
    * Interactive documentation portal allowing live exploration, testing, and debugging of all API endpoints directly within the browser.

---

### 🎮 3. Controller Layer (Routing & Request Orchestration)
The **Controller** layer serves as the intermediary orchestrator between incoming requests, the **Models**, and the **Views**. In accordance with clean MVC separation, the application provides specialized Web and API controllers:

* **1. `UserController` (`server/controllers/UserController.js`) — Web User Views & CRUD**:
  * Manages browser-facing HTTP routes, static HTML delivery, and web-oriented CRUD operations with View Layer:
    * `home(req, res)`: Serves the landing page view (`GET /` $\rightarrow$ `index.html`).
    * `about(req, res)`: Serves the institutional about page view (`GET /about` $\rightarrow$ `about.html`).
    * `index(req, res)`: [CRUD: Read All] Serves the interactive alumni directory dashboard view layer (`GET /users`, `GET /alumni` $\rightarrow$ `alumni.html`).
    * `create(req, res)`: [CRUD: Create Form] Renders the HTML form view for registering a new alumnus (`GET /users/create`, `GET /users/new`).
    * `store(req, res)`: [CRUD: Store] Handles web form submissions for creating new alumni records (`POST /users` $\rightarrow$ persists via Model & redirects to `/users`).
    * `show(req, res)`: [CRUD: Read One] Renders individual alumni profile card view with Edit & Delete action buttons (`GET /users/:id`).
    * `edit(req, res)`: [CRUD: Edit Form] Renders the pre-filled HTML form view to update an existing alumnus (`GET /users/:id/edit`).
    * `update(req, res)`: [CRUD: Update] Handles web form updates (`POST /users/:id/update`, `POST /users/:id` $\rightarrow$ updates via Model & redirects to `/users/:id`).
    * `destroy(req, res)`: [CRUD: Delete] Handles web deletion actions (`POST /users/:id/delete`, `GET /users/:id/delete` $\rightarrow$ deletes via Model & redirects to `/users`).

* **2. `ApiUserController` (`server/controllers/ApiUserController.js`) — RESTful API Operations**:
  * Manages all headless JSON REST API endpoints for alumni users:
    * `getAll(req, res)`: `GET /api/users` $\rightarrow$ Returns all alumni with optional query filtering (`200 OK`).
    * `getById(req, res)`: `GET /api/users/:id` $\rightarrow$ Retrieves single user or `404 Not Found`.
    * `create(req, res)`: `POST /api/users` $\rightarrow$ Validates input and persists new user (`201 Created` or `400/409`).
    * `update(req, res)`: `PUT /api/users/:id` $\rightarrow$ Full entity replacement (`200 OK` or `400/404/409`).
    * `patch(req, res)`: `PATCH /api/users/:id` $\rightarrow$ Selective field update (`200 OK` or `400/404/409`).
    * `delete(req, res)`: `DELETE /api/users/:id` $\rightarrow$ Removes user record (`200 OK` or `404 Not Found`).

* **3. `AnnouncementController` (`server/controllers/AnnouncementController.js`) — Web Announcement Management**:
  * Manages browser-facing views and form submissions for the Announcement Management Interface:
    * `index(req, res)`: Serves the interactive Announcement Management Interface (`GET /announcements` $\rightarrow$ `announcements.html`).
    * `create(req, res)`: Renders the HTML form view to compose a new announcement (`GET /announcements/create`, `GET /announcements/new`).
    * `store(req, res)`: Processes announcement creation form submission and redirects (`POST /announcements` $\rightarrow$ redirects to `/announcements`).
    * `show(req, res)`: Renders formatted single announcement detail card view with category badges, author info, and action controls (`GET /announcements/:id`).
    * `edit(req, res)`: Renders pre-populated HTML form view for modifying announcement attributes (`GET /announcements/:id/edit`).
    * `update(req, res)`: Processes update form submission and redirects (`POST /announcements/:id/update` $\rightarrow$ redirects to `/announcements/:id`).
    * `destroy(req, res)`: Processes deletion form submission and redirects (`POST /announcements/:id/delete` $\rightarrow$ redirects to `/announcements`).

* **4. `ApiAnnouncementController` (`server/controllers/ApiAnnouncementController.js`) — RESTful API Operations**:
  * Manages all headless JSON REST API endpoints for announcements:
    * `getAll(req, res)`: `GET /api/announcements` $\rightarrow$ Returns all announcements with query, category, status, and priority filters (`200 OK`).
    * `getById(req, res)`: `GET /api/announcements/:id` $\rightarrow$ Retrieves single announcement or `404 Not Found`.
    * `create(req, res)`: `POST /api/announcements` $\rightarrow$ Validates input and persists announcement (`201 Created` or `400`).
    * `update(req, res)`: `PUT /api/announcements/:id` $\rightarrow$ Full replacement of announcement (`200 OK` or `400/404`).
    * `patch(req, res)`: `PATCH /api/announcements/:id` $\rightarrow$ Selective attribute mutation (`200 OK` or `400/404`).
    * `delete(req, res)`: `DELETE /api/announcements/:id` $\rightarrow$ Removes announcement (`200 OK` or `404 Not Found`).

* **5. `JobController` (`server/controllers/JobController.js`) — Web Career Board Management**:
  * Manages browser-facing career board views and job submission lifecycles:
    * `index(req, res)`: Serves the Career Board UI (`GET /jobs`).
    * `create(req, res)`: Renders HTML form view to author a new vacancy (`GET /jobs/create`).
    * `store(req, res)`: Processes job publication form submission (`POST /jobs`).
    * `show(req, res)`: Renders detailed job opportunity card (`GET /jobs/:id`).
    * `edit(req, res)`: Renders pre-populated form view for job modifications (`GET /jobs/:id/edit`).
    * `update(req, res)`: Processes update form submission (`POST /jobs/:id/update`).
    * `destroy(req, res)`: Processes job deletion (`POST /jobs/:id/delete`).
    * `userJobs(req, res)`: Serves nested sub-resource web view of jobs authored by a specific alumnus (`GET /users/:userId/jobs`).

* **6. `ApiJobController` (`server/controllers/ApiJobController.js`) — RESTful API Operations (Direct & Nested)**:
  * Manages headless JSON REST API endpoints supporting both direct and nested routes:
    * `getAll(req, res)`: `GET /api/jobs` or `GET /api/users/:userId/jobs` $\rightarrow$ Returns active openings with dynamic author scoping (`200 OK`).
    * `getById(req, res)`: `GET /api/jobs/:id` or `GET /api/users/:userId/jobs/:id` $\rightarrow$ Retrieves single job, enforcing user ownership in nested scope (`200 OK` or `404 Not Found`).
    * `create(req, res)`: `POST /api/jobs` or `POST /api/users/:userId/jobs` $\rightarrow$ Creates new job vacancy with automatic poster binding (`201 Created` or `400`).
    * `update(req, res)`: `PUT /api/jobs/:id` or `PUT /api/users/:userId/jobs/:id` $\rightarrow$ Full job entity update with ownership check (`200 OK` or `400/403/404`).
    * `patch(req, res)`: `PATCH /api/jobs/:id` or `PATCH /api/users/:userId/jobs/:id` $\rightarrow$ Selective field update with ownership check (`200 OK` or `400/403/404`).
    * `delete(req, res)`: `DELETE /api/jobs/:id` or `DELETE /api/users/:userId/jobs/:id` $\rightarrow$ Deletes job vacancy with ownership check (`200 OK` or `404 Not Found`).
    * `apply(req, res)`: `POST /api/jobs/:id/apply` $\rightarrow$ Processes candidate applications.

* **7. `ApplicationController` (`server/controllers/ApplicationController.js`) — Web Candidate & Recruitment Management**:
  * Manages browser-facing candidate tracking, review cards, and application forms:
    * `index(req, res)`: Applications Management Dashboard (`GET /applications`).
    * `show(req, res)`: Comprehensive candidate review card with resume and pitch (`GET /applications/:id`).
    * `create(req, res)`: Nested application submission form for a vacancy (`GET /jobs/:jobId/apply`).
    * `store(req, res)`: Processes application submission form (`POST /jobs/:jobId/apply`).
    * `userApplications(req, res)`: Nested view of applications submitted by an alumnus (`GET /users/:userId/applications`).

* **8. `ApiApplicationController` (`server/controllers/ApiApplicationController.js`) — RESTful API Operations (Direct & Nested)**:
  * Manages headless JSON REST API operations supporting multi-level nested routing:
    * `getAll(req, res)`: `GET /api/applications`, `GET /api/jobs/:jobId/applications`, `GET /api/users/:userId/applications` $\rightarrow$ Returns scoped applications (`200 OK`).
    * `getById(req, res)`: `GET /api/applications/:id` $\rightarrow$ Retrieves single application with scope check (`200 OK` or `404/403`).
    * `create(req, res)`: `POST /api/applications` or `POST /api/jobs/:jobId/applications` $\rightarrow$ Submits candidate application with duplicate prevention (`201 Created` or `400/409`).
    * `update(req, res)`: `PUT /api/applications/:id` $\rightarrow$ Updates candidate review state and notes (`200 OK` or `400/404`).
    * `patch(req, res)`: `PATCH /api/applications/:id` $\rightarrow$ Partial status mutation (`200 OK`).
    * `delete(req, res)`: `DELETE /api/applications/:id` $\rightarrow$ Withdraws application (`200 OK`).

* **9. `AdminController` (`server/controllers/AdminController.js`) — Platform Governance & Date Audit**:
  * Restricted strictly to `admin` principals (`requireAuth + requireAdmin`):
    * `overview(req, res)`: `GET /api/admin/overview` $\rightarrow$ Live aggregate counts across `users`, `announcements`, `job_postings`, and `applications`.
    * `updateUserRole(req, res)`: `PATCH /api/admin/users/:id/role` $\rightarrow$ Assigns `student`, `alumni`, `coordinator`, or `admin` in PostgreSQL.
    * `updateRecordDates(req, res)`: `PATCH /api/admin/dates/:resource/:id` $\rightarrow$ Updates timestamps/deadlines (`created_at`, `deadline`, `applied_at`, `graduation_year`) and workflow states across core tables.
    * `getErrorLogs(req, res)`: `GET /api/admin/logs` $\rightarrow$ Streams trailing audit entries from `server/logs/error.logs`.

* **Modular Routing Layer (`server/routes/`)**:
  * **`userRoutes.js` (`server/routes/userRoutes.js`)**: Browser page routes (`/`, `/about`, `/login`, `/register`, `/logout`, `/profile`, `/me`, `/alumni`, `/users`, `/404`) with ownership/admin guards on mutations.
  * **`apiUserRoutes.js` (`server/routes/apiUserRoutes.js`)**: REST endpoints mounted at `/api/users`, including `/register`, `/login`, `/logout`, `/me`, `/navigation`, and nested `/:userId/announcements`, `/:userId/profile`, `/:userId/applications`.
  * **`announcementRoutes.js` / `apiAnnouncementRoutes.js`**: Browser & REST routes for campus bulletins with staff role and author-ownership guards.
  * **`jobRoutes.js` / `apiJobRoutes.js`**: Browser & REST routes for job postings (`mergeParams: true` + nested `/api/jobs/:jobId/applications`).
  * **`applicationRoutes.js` / `apiApplicationRoutes.js`**: Browser & REST candidate application tracking (`mergeParams: true`) scoped to applicant identity or staff reviewers.
  * **`adminRoutes.js` (`server/routes/adminRoutes.js`)**: Mounts `/admin` and `/api/admin/*` protected by `requireAuth + requireAdmin`.

* **Application Dispatcher & System Endpoints (`server/server.js`)**:
  * Initializes ordered Express middleware (`loggerMiddleware`, `attachAuthSession`, `express.json()`, `urlencoded`, `express.static`).
  * Mounts API routers (`/api/users`, `/api/announcements`, `/api/jobs`, `/api/applications`), web routers (`userRoutes`, `announcementRoutes`, `jobRoutes`, `applicationRoutes`, `adminRoutes`), and fallback Error Guardians (`notFoundGuardian`, `serverErrorGuardian`).
  * Serves interactive OpenAPI 3.0 documentation via Swagger UI (`/api/swagger`) and raw spec (`/api/swagger.json`), plus diagnostics (`GET /api/health`).

---

### 🔄 Request-Response Lifecycle Flow

The following sequence diagram illustrates how an action performed in the **View** flows through the **Controller** and **Model**, and returns updated state to the user:

```mermaid
sequenceDiagram
    autonumber
    actor User as 👤 Alumni / User
    participant View as 👁️ View (alumni.html)
    participant Controller as 🎮 Controller (ApiUserController)
    participant Model as 🧠 Model (User.js)

    User->>View: 1. Opens "Add Alumni" modal & submits form
    View->>Controller: 2. POST /api/users (JSON payload via fetch)
    Note over Controller: Validates name & email presence<br/>Calls User.create()
    alt Validation Failed (Missing fields or duplicate email)
        Controller-->>View: 3a. Return HTTP 400 or HTTP 409 (Error JSON)
        View-->>User: 4a. Display error toast ("Already registered / Required fields missing")
    else Validation Succeeded
        Controller->>Model: 3b. User.create(userData)
        Model-->>Controller: 4b. Return created User entity
        Controller-->>View: 5. Return HTTP 201 Created (Success JSON)
        View->>Controller: 6. GET /api/users (Trigger automatic directory refresh)
        Controller->>Model: 7. User.findAll()
        Model-->>Controller: 8. Return users array
        Controller-->>View: 9. Return HTTP 200 OK (Updated alumni array)
        View-->>User: 10. Close modal, render updated cards & show success toast
    end
```

---

## 📁 Project Directories, Folders & Files Structure

The comprehensive mapping below details every directory, folder, and file across the project, identifying its exact architectural layer and purpose:

```text
alumni-tracker/
│
├── .postman/                                   # [Testing Configuration]
│   └── resources.yaml                          # Postman workspace definition & local metadata
│
├── postman/                                    # [API Testing & Verification]
│   ├── collections/                            # Automated API request test collections
│   ├── documents/                              # Supplementary API documentation & notes
│   ├── environments/                           # Postman environment variables (Local / Docker)
│   ├── flows/                                  # API workflow sequences & automation
│   ├── globals/                                # Global variable definitions
│   │   └── workspace.globals.yaml
│   ├── mocks/                                  # Mock server configurations
│   └── specs/                                  # OpenAPI / API specifications
│
└── Alumni/                                     # [Main Application Workspace]
    ├── .dockerignore                           # [DevOps] Excludes node_modules & temp files from Docker context
    ├── .gitignore                              # [VCS] Git version control exclusion rules
    ├── Dockerfile                              # [DevOps] Node.js 18 Alpine container image specification
    ├── docker-compose.yml                      # [DevOps] Multi-container orchestration, port mapping & live volume mount
    ├── README.md                               # [Documentation] Comprehensive project documentation & architecture guide
    ├── DDD.md                                  # [Documentation] Data Design Document (CDM, LDM, PDM, RBAC & DDL)
    ├── brand.md                                # [Documentation] Brand identity, institutional tone & visual tokens
    ├── design.md                               # [Documentation] Clubhouse + MIS 2021 DESIGN.md visual specification
    ├── docker-start.ps1 / .bat                 # [DevOps] Launches Docker Desktop & containerized services
    ├── db-init.ps1 / .bat                      # [Persistence CLI] Initializes PostgreSQL schema & extensions
    ├── db-migrate.ps1 / .bat                   # [Persistence CLI] Executes versioned migrations inside container
    ├── db-seed.ps1 / .bat                      # [Persistence CLI] Executes DatabaseSeeder pipeline
    │
    ├── database/                               # 🗄️ [SQL BASELINE]
    │   └── init.sql                            # Initial PostgreSQL DDL, pgcrypto extension & constraints
    │
    └── server/                                 # [Application Server Root]
        ├── .env                                # [Config] Environment variables (PORT=5000, NODE_ENV, DATABASE_URL)
        ├── db.js                               # 🗄️ [Database Pool] PostgreSQL pg.Pool connection & health wrapper
        ├── package.json                        # [Manifest] Project metadata, NPM dependencies & run scripts
        ├── package-lock.json                   # [Manifest] Deterministic dependency lockfile
        │
        ├── database/                           # 🌱 [MIGRATIONS, FACTORIES & SEEDERS]
        │   ├── migrate.js                      # Custom versioned migration runner with schema_migrations ledger
        │   ├── migrations/                     # 001_create_initial_schema.js, 002_create_job_postings_table.js, 003_create_applications_table.js
        │   ├── factories/                      # Factory.js, UserFactory.js, AlumniProfileFactory.js, AnnouncementFactory.js, JobPostingFactory.js, ApplicationFactory.js
        │   └── seeders/                        # DatabaseSeeder.js, UserSeeder.js, AnnouncementSeeder.js, JobPostingSeeder.js, ApplicationSeeder.js
        │
        ├── middleware/                         # 🛡️ [MIDDLEWARE & SECURITY LAYER]
        │   ├── logger.js                       # Terminal HTTP Logger (<time> <method> <route> <res-type> <duration>) & error file trigger
        │   ├── authSession.js                  # Signed HttpOnly cookie (alumni_session) & Bearer token HMAC-SHA256 verification
        │   ├── authMiddleware.js               # RBAC & ownership guards (requireAuth, requireRole, requireOwnership, preventRoleEscalation, getNavigationByRole)
        │   ├── notFoundGuardian.js             # 404 Guardian (Structured JSON for API & generic /404 redirect for browsers)
        │   └── serverErrorGuardian.js          # 5xx Server Error Guardian (Exception handling, diagnostic reasons & fallback modal)
        │
        ├── logs/                               # 📁 [LOGGING & AUDIT ARTIFACTS]
        │   ├── error.logs                      # Persistent append-only HTTP 4xx & 5xx error ledger with diagnostics & stack traces
        │   └── mail.logs                       # Mailtrap API dispatch & unconfigured fallback audit log
        │
        ├── services/                           # 📧 [SERVICE LAYER]
        │   └── mailService.js                  # Mailtrap Email API provider (Sandbox & Live Sending REST client)
        │
        ├── routes/                             # 🚦 [ROUTING LAYER]
        │   ├── userRoutes.js                   # Web routes (/, /about, /login, /register, /logout, /profile, /me, /alumni, /users, /404)
        │   ├── apiUserRoutes.js                # REST API routes (/api/users, /register, /login, /logout, /me, /navigation, nested sub-resources)
        │   ├── announcementRoutes.js           # Web routes mapped to AnnouncementController (/announcements)
        │   ├── apiAnnouncementRoutes.js        # REST API routes mapped to ApiAnnouncementController (/api/announcements)
        │   ├── jobRoutes.js                    # Web routes mapped to JobController (/jobs)
        │   ├── apiJobRoutes.js                 # REST API routes mapped to ApiJobController (/api/jobs, /:jobId/applications)
        │   ├── applicationRoutes.js            # Web routes mapped to ApplicationController (/applications, /jobs/:jobId/apply)
        │   ├── apiApplicationRoutes.js         # REST API routes mapped to ApiApplicationController (/api/applications)
        │   └── adminRoutes.js                  # Protected Admin routes (/admin, /api/admin/overview, /users/:id/role, /dates/:resource/:id, /logs)
        │
        ├── controllers/                        # 🎮 [CONTROLLER LAYER]
        │   ├── UserController.js               # Web User & View Controller (owner/admin-aware show, edit, create, store, update, destroy)
        │   ├── ApiUserController.js            # RESTful JSON User & Auth Controller (register, login, logout, me, navigation, CRUD)
        │   ├── AnnouncementController.js       # Web Announcement Controller (index, show, create, store, edit, update, destroy)
        │   ├── ApiAnnouncementController.js    # RESTful JSON Announcement Controller (published/draft scoping + CRUD)
        │   ├── JobController.js                # Web Career Board Controller (index, show, create, store, edit, update, destroy)
        │   ├── ApiJobController.js             # RESTful JSON Career Controller (getAll, getById, create, update, patch, delete, apply)
        │   ├── ApplicationController.js        # Web Application Ledger Controller (index, show, create, store, userApplications)
        │   ├── ApiApplicationController.js     # RESTful JSON Application Controller (role-scoped CRUD & candidate matching)
        │   └── AdminController.js              # Admin Control Controller (overview, role assignment, record/date manipulation, audit logs)
        │
        ├── models/                             # 🧠 [MODEL / DAO LAYER — PostgreSQL]
        │   ├── User.js                         # PostgreSQL users + alumni_profiles DAO with pgcrypto verifyCredentials & transactions
        │   ├── Announcement.js                 # PostgreSQL announcements DAO with author join, pinned sort & status filters
        │   ├── JobPosting.js                   # PostgreSQL job_postings DAO with title (max 120), wage multiplier & GIN skills search
        │   └── Application.js                  # PostgreSQL applications DAO (M:N associative joins & duplicate prevention)
        │
        ├── swagger.js                          # 🧠 [API SCHEMA CONTRACTS] OpenAPI 3.0 spec & Swagger UI config
        ├── server.js                           # 🎮 [DISPATCHER & HEALTH SERVICE] Express bootstrap, router mounting, /api/health & guardians
        │
        └── public/                             # 👁️ [VIEW LAYER] Client-Facing Presentation
            ├── index.html                      # [View - Home] Landing page, campus carousel & Error Guardian modal
            ├── about.html                      # [View - About] University, department (YBS) & project mission info
            ├── alumni.html                     # [View - Alumni] Interactive directory & role-aware controls
            ├── announcements.html              # [View - Announcements] Management Interface with author/staff-scoped actions
            ├── jobs.html                       # [View - Jobs] Career Board UI with role-aware posting & self-application modal
            ├── applications.html               # [View - Applications] Candidate Pipeline Ledger & status transitions
            ├── login.html                      # [View - Auth] Sign-in & active session card with quick-fill accounts
            ├── register.html                   # [View - Auth] Self-service registration for students and graduates
            ├── profile.html                    # [View - Personal Workspace] Auth-protected hub (/profile): self edit, my apps & job matches
            ├── admin.html                      # [View - Admin Center] Admin-only panel (/admin): RBAC roles, dates & error log audit
            ├── 404.html                        # [View - Generic 404] Branded standalone 404 error page with diagnostic reason
            │
            ├── js/
            │   └── auth-nav.js                 # [Client Service] Dynamic role-based navbar renderer & logout handler
            │
            └── css/
                └── style.css                   # [View - Styling] Global Clubhouse + MIS 2021 stylesheet & responsive tokens
```

---

### 📊 Component Mapping & Responsibility Matrix

| Path | Layer | Service / Type | Primary Responsibilities |
| :--- | :--- | :--- | :--- |
| **`Alumni/server/middleware/logger.js`** | **Middleware** | Observability Service | Real-time terminal HTTP telemetry (`<time> <method> <route> <status> <duration>`) and `4xx`/`5xx` disk persistence. |
| **`Alumni/server/middleware/authSession.js`** | **Middleware** | Auth & Session Service | Signs and verifies HMAC-SHA256 tokens across `alumni_session` `HttpOnly` cookies and `Authorization: Bearer` headers. |
| **`Alumni/server/middleware/authMiddleware.js`** | **Middleware** | RBAC & Nav Service | Enforces `requireAuth`, `requireRole`, `requireOwnership`, `preventRoleEscalation`, and generates role-scoped navigation (`getNavigationByRole`). |
| **`Alumni/server/middleware/notFoundGuardian.js`** | **Middleware** | Error Recovery | Intercepts unhandled routes: returns structured JSON (`404`) for API clients or redirects browsers to `/404`. |
| **`Alumni/server/middleware/serverErrorGuardian.js`** | **Middleware** | Error Recovery | Traps `5xx` exceptions, logs stack traces, returns sanitized JSON for API or triggers homepage modal for browsers. |
| **`Alumni/server/logs/error.logs`** | **Artifact** | Audit Ledger | Persistent append-only log storing `4xx`/`5xx` security & runtime events with timestamps, IPs, reasons, and stacks. |
| **`Alumni/server/services/mailService.js`** | **Service** | Mailtrap API Provider | Dispatches transactional welcome, application status, RBAC audit, and test emails via Mailtrap Sandbox/Live REST APIs. |
| **`Alumni/server/models/User.js`** | **Model / DAO** | Auth & Profile DAO | Transactional PostgreSQL `users` + `alumni_profiles` DAO with `pgcrypto` `crypt()` verification and credential stripping. |
| **`Alumni/server/models/Announcement.js`** | **Model / DAO** | Announcements DAO | PostgreSQL `announcements` queries joined with author identity, pinned sorting, and category/status filtering. |
| **`Alumni/server/models/JobPosting.js`** | **Model / DAO** | Career DAO | PostgreSQL `job_postings` DAO enforcing title limits, optional fields, `minWageMultiplier`, `processDuration`, and GIN skill filters. |
| **`Alumni/server/models/Application.js`** | **Model / DAO** | Applications DAO | PostgreSQL associative `M:N` DAO resolving candidate submissions, duplicate constraints, and status workflows. |
| **`Alumni/server/db.js`** | **Persistence** | DB Connection Pool | Manages `pg.Pool` connections to PostgreSQL 15 (`alumni-postgres`) with retry logic and graceful shutdown. |
| **`Alumni/server/database/`** | **Persistence** | Migrations & Seeders | Runs versioned schema migrations (`001`–`003`) and factory-driven data seeding (`DatabaseSeeder.js`). |
| **`Alumni/server/controllers/AdminController.js`** | **Controller** | Admin Service | Provides `/api/admin/overview`, `/api/admin/users/:id/role`, `/api/admin/dates/:resource/:id`, and `/api/admin/logs`. |
| **`Alumni/server/controllers/ApiUserController.js`** | **Controller** | User & Auth API | Exposes REST `/api/users` CRUD plus `/register`, `/login`, `/logout`, `/me`, and `/navigation`. |
| **`Alumni/server/controllers/Api*Controller.js`** | **Controller** | Domain REST APIs | Handles JSON CRUD and RBAC scoping for `Announcement`, `JobPosting`, and `Application` resources. |
| **`Alumni/server/controllers/*Controller.js`** | **Controller** | Web SSR Controllers | Delivers HTML views and handles browser form actions (`User`, `Announcement`, `Job`, `Application`). |
| **`Alumni/server/routes/*.js`** | **Routing** | Web & API Routers | 9 modular Express routers (`userRoutes`, `apiUserRoutes`, `adminRoutes`, `jobRoutes`, `apiJobRoutes`, etc.) attaching RBAC guards. |
| **`Alumni/server/public/js/auth-nav.js`** | **View / Client** | Dynamic Nav Service | Hydrates `#navLinks` from `/api/users/navigation`, dispatches `auth:ready`, and handles sign-out. |
| **`Alumni/server/public/{admin,profile,login,register}.html`** | **View** | Auth & Role UIs | Dedicated interfaces for authentication (`/login`, `/register`), personal user hub (`/profile`), and system governance (`/admin`). |
| **`Alumni/server/public/{index,about,alumni,jobs,announcements,applications,404}.html`** | **View** | Portal UIs | Core public & role-reactive pages styled with [`css/style.css`](./server/public/css/style.css). |
| **`Alumni/server/server.js`** | **Dispatcher** | Bootstrap & Health | Registers middleware pipeline, Swagger UI (`/api/swagger`), routers, and live OS diagnostics (`GET /api/health`). |
| **`Alumni/docker-compose.yml` & `Dockerfile`** | **Infrastructure** | Docker Services | Orchestrates **`alumni`** (Node.js API/UI `:5000`) and **`alumni-postgres`** (PostgreSQL 15 `:5432`) services. |

---

### 🐳 Runtime Container & Service Topology

Both application services run together seamlessly inside Docker Compose (`docker-compose.yml`):

```text
docker-compose.yml
├── alumni (Node.js 18 + Express + nodemon :5000)
│   ├── Express HTTP Pipeline (logger → authSession → routers → guardians)
│   ├── Serves HTML5/CSS3/JS View Layer & Swagger UI (/api/swagger)
│   └── Connects via pg.Pool to postgresql://postgres:postgres@db:5432/alumni_db
└── db / alumni-postgres (postgres:15-alpine :5432)
    ├── Persistent volume: postgres_data (/var/lib/postgresql/data)
    ├── Bootstrap DDL: database/init.sql + pgcrypto extension
    └── Healthcheck: pg_isready -U postgres -d alumni_db
```

> 💡 **Data Architecture & Persistence Mapping:** To inspect the complete database ER schema, normalization proofs, and RBAC matrices, consult [**Data Design Documentation (`DDD.md`)**](./DDD.md).

---

## 🛡️ Enterprise HTTP Middleware Suite & Resilience Guardians

The Alumni Tracker backend implements an observability and error-resilience middleware pipeline mounted inside [`server/server.js`](./server/server.js). It guarantees real-time terminal telemetry, persistent file logging for diagnostics, and user-friendly error recovery screens rather than raw browser JSON errors.

```mermaid
flowchart TD
    Req["🌐 Incoming HTTP Request"] --> Logger["📡 Terminal Logger Middleware<br/>(server/middleware/logger.js)"]
    Logger --> Parsers["📦 Body Parsers & Multer<br/>(express.json, urlencoded, multer)"]
    Parsers --> Routes["🚦 Router Pipeline<br/>(userRoutes, apiJobRoutes, etc.)"]
    
    Routes -->|Route Matched & Handled| SuccessRes["✅ HTTP Response (2xx/3xx)"]
    SuccessRes --> LogOutput["🖥️ Terminal Stdout Log<br/>'10:20:30 POST /user 201 18ms'"]
    
    Routes -->|Route Not Found| Guardian404["🛡️ 404 Guardian Middleware<br/>(server/middleware/notFoundGuardian.js)"]
    Guardian404 -->|Path starts with /api/ or JSON Accept| API404["📄 Structured JSON (Status 404 + Reason)"]
    Guardian404 -->|Standard Browser Navigation| Web404["🚫 Redirect to Generic 404 Page<br/>(/404?route=...&reason=...)"]
    Web404 --> View404["👁️ Generic 404 View: 404.html<br/>(HTTP 404 Not Found)"]
    
    Routes -->|Unhandled Exception / Error| Guardian5xx["💥 5xx Server Error Guardian<br/>(server/middleware/serverErrorGuardian.js)"]
    Guardian5xx -->|API Client| API500["📄 Structured JSON (Status 500 + Reason)"]
    Guardian5xx -->|Browser Client| Web500["🔔 In-Site Modal / Homepage Fallback<br/>(Modal ?error=500&reason=...)"]
    
    API404 & Web404 & API500 & Web500 --> ErrorPersistence["💾 Append to Persistent Error Ledger<br/>(server/logs/error.logs)"]
```

### 1. Terminal HTTP Logger Middleware (`server/middleware/logger.js`)
To provide real-time developer observability during development and in Docker logs, every HTTP request passing through the server writes a formatted telemetry line to `stdout` when the response stream finishes (`res.on('finish')`).

* **Telemetry Format:**
  ```text
  <time> <method> <route> <res-type> <duration>
  ```
* **Sample Terminal Logs:**
  ```text
  10:20:30 POST /user 201 18ms
  10:20:35 GET /api/jobs 200 12ms
  10:20:42 GET /nonexistent-page 404 4ms
  10:20:55 POST /api/jobs 400 9ms
  10:21:10 GET /api/trigger-500 500 15ms
  ```

| Parameter | Format / Origin | Example | Purpose & Description |
| :--- | :--- | :--- | :--- |
| **`time`** | `HH:MM:SS` (Local Time) | `10:20:30` | Wall-clock execution timestamp of the completed request. |
| **`method`** | `req.method` | `POST` | HTTP request method (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`). |
| **`route`** | `req.originalUrl` | `/user` | Requested URL endpoint and query path. |
| **`res-type`** | `res.statusCode` | `201` | Final HTTP status code sent to the client. |
| **`duration`** | `<ms>ms` | `18ms` | Total round-trip latency calculated via high-resolution timer. |

---

### 2. Persistent Error Ledger (`server/logs/error.logs`)
All requests resulting in client-side faults (`4xx`) or server exceptions (`5xx`) are automatically intercepted and recorded into a persistent on-disk log file located at [`server/logs/error.logs`](./server/logs/error.logs).

* **Audit Entry Schema:**
  ```text
  [2026-11-11T07:35:12.890Z] [404 Not Found] GET /asdasdasd - 4ms - IP: ::1
    Reason: Aradığınız '/asdasdasd' sayfası sitemizde mevcut değil veya taşınmış olabilir.
  --------------------------------------------------------------------------------
  [2026-11-11T07:40:02.140Z] [500 Internal Server Error] GET /api/trigger-500 - 15ms - IP: ::1
    Reason: Unhandled synthetic test error
    Stack: Error: Unhandled synthetic test error at /app/server.js:145:9 ...
  --------------------------------------------------------------------------------
  ```
* **Container Synchronization:** The directory `server/logs` is mounted within the Docker host volume, preserving error histories across container reboots and orchestrations.

---

### 3. 404 Guardian Middleware & Generic 404 Page (`server/middleware/notFoundGuardian.js`)
Unhandled routes are caught by the `notFoundGuardian` middleware. Instead of serving an unstyled black screen with raw JSON to human users, it distinguishes between programmatic API consumers and web browsers:

1. **REST API Clients (`/api/*` or `Accept: application/json`):**
   Returns standardized JSON payload with status 404, request path, HTTP method, and a contextual diagnostic `reason`:
   ```json
   {
     "success": false,
     "status": 404,
     "error": "Not Found",
     "method": "GET",
     "path": "/api/nonexistent-route",
     "reason": "Endpoint 'GET /api/nonexistent-route' was not found. Please check the URL path, HTTP method, or consult the API specification at /api/swagger.",
     "timestamp": "2026-11-11T07:26:56.641Z"
   }
   ```
2. **Browser Navigations:**
   Redirects invalid URL requests to the dedicated **Generic 404 Page (`/404`)**:
   - URL: `/404?route=${encodeURIComponent(path)}&reason=${encodeURIComponent(reason)}`
   - Served by `userRoutes.js` via template [`server/public/404.html`](./server/public/404.html) with true `HTTP 404 Not Found` response code.
   - Branded in Istanbul University Navy/Gold styling, featuring the University emblem, dynamic route indicator, diagnostic problem explanation, and instant navigation shortcuts (*"Ana Sayfa"*, *"Mezun Rehberi"*, *"İş İlanları"*).

---

### 4. 5xx Server Error Guardian Middleware (`server/middleware/serverErrorGuardian.js`)
Handles unhandled exceptions, database query failures, and constraint violations:
- **Crash Prevention:** Traps synchronous and asynchronous Express errors using 4-argument error signature `(err, req, res, next)`.
- **API Response:** Returns sanitized JSON response with status 500 and sanitized `reason` without exposing internal security secrets.
- **In-Site Error Guardian Modal:** For browser requests, preserves user state by redirecting to `/` with query parameters `?error=500&reason=...`, triggering an accessible, styled diagnostic modal overlay embedded in `server/public/index.html`.

---

## 🔐 Authentication, Authorization (RBAC) & Role-Specific Pages

Alumni Tracker implements end-to-end authentication, four-role access control (`student`, `alumni`, `coordinator`, `admin`), ownership scoping, a dedicated Admin Panel (`/admin`), role-based dynamic navigation, and user-specific personal workspaces (`/profile`).

```mermaid
flowchart LR
    REQ["HTTP Request"] --> SESS["attachAuthSession<br/>(alumni_session cookie or Bearer token)"]
    SESS --> AUTH["requireAuth<br/>(401 JSON or 302 /login)"]
    AUTH --> ROLE["requireRole / requireStaff / requireAdmin<br/>(403 Forbidden if disallowed)"]
    ROLE --> OWN["requireOwnership + preventRoleEscalation<br/>(Match userId/authorId/applicantId or admin bypass)"]
    OWN --> CTRL["Controller & PostgreSQL<br/>(pgcrypto crypt & parameterized queries)"]
```

### 1. Session & Credential Security (`server/middleware/authSession.js`, `User.js`)
* **Password Hashing:** `User.create()` hashes credentials with PostgreSQL `pgcrypto` (`crypt($2, gen_salt('bf', 10))`). `User.verifyCredentials()` verifies login attempts directly via `u.password_hash = crypt($2, u.password_hash)`.
* **Dual Transport Tokens:** `attachAuthSession` validates HMAC-SHA256 signed tokens (`SESSION_SECRET || JWT_SECRET`) supplied via either:
  * `alumni_session` cookie (`HttpOnly; Path=/; SameSite=Lax`, 24h TTL or 7d when `remember` is checked), or
  * `Authorization: Bearer <token>` header (returned in JSON by `POST /api/users/login` and `POST /api/users/register`).
* **Self-Registration Policy:** `POST /api/users/register` (`GET /register`) creates `student` or `alumni` accounts. A member can switch between the two from `/profile`. Asking for `coordinator` or `admin` returns `HTTP 403`; an admin grants those roles from `/admin`. The role is read from the database on every request.
* **Rate Limits (`rateLimit.js`):** login 10, code checks 15 and code requests 5 per address and account in 15 minutes, and 20 codes per account in a day (`HTTP 429`).
* **Password Change:** the session token carries a keyed mark of the stored password, so a password reset ends every older session.
* **Drafts:** draft and archived job postings and announcements are returned to `coordinator` and `admin` only.
* **CV Files (`privateUploads.js`):** `/uploads/resumes/*` is not served statically. Only the owner, `coordinator` and `admin` can open a CV; photos under `/uploads/avatars/` stay public.
* **Logout Flows:** `POST /api/users/logout` clears the cookie (`Max-Age=0`) via JSON; `GET /logout` clears the cookie and redirects (`302`) to `/login?loggedOut=1`.

### 2. RBAC & Ownership Middleware Guards (`server/middleware/authMiddleware.js`)
| Middleware / Helper | Responsibility | Unauthorized / Forbidden Behavior |
| :--- | :--- | :--- |
| **`requireAuth`** | Enforces valid authenticated session (`req.authUser`) | API: `401 Unauthorized` JSON · Browser: `302` redirect to `/login?redirect=<path>` |
| **`requireRole(...roles)`** | Verifies `users.role` (`requireAdmin`, `requireStaff`) | `403 Forbidden` (logged via `res.locals.errorReason` to `server/logs/error.logs`) |
| **`requireOwnership(resolver, opts)`** | Enforces owner identity (`resolveParamUserOwner`, `resolveAnnouncementOwner`, `resolveApplicationOwner`) with configurable role bypass (`['admin']`) | `404 Not Found` if target missing · `403 Forbidden` on cross-user access |
| **`preventRoleEscalation`** | Blocks non-admin attempts to mutate `userRole` / `user_role` on `PUT`/`PATCH /api/users/:id` while preserving professional `jobTitle` edits | `403 Forbidden` |
| **`getNavigationByRole(user)`** | Produces menu links scoped to `guest`, `student`, `alumni`, `coordinator`, or `admin` | Powers `GET /api/users/navigation` and [`auth-nav.js`](./server/public/js/auth-nav.js) |

### 3. Role Matrix & Public vs. User-Specific Pages
| Page / Feature | Guest | `student` / `alumni` | `coordinator` | `admin` | Scope Notes |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Public Pages** (`/`, `/users`, `/jobs`, `/announcements`, `/about`) | Read | Read | Read | Read | Draft announcements hidden from guests/`alumni`; `+ Yeni`, `Düzenle`, `Sil` controls dynamically hidden unless authorized |
| **Single Profile View** (`/users/:id`) | Read Public | Edit Own | Edit Own | Edit + Delete Any | Own `Düzenle` & `/profile` shortcut shown only to owner/`admin`; `Kaydı Sil` shown only to `admin` |
| **Academic Staff** (`/academics`) | Read | Read | Read | Read + Edit in `/admin` | Source: mis-iktisat.istanbul.edu.tr |
| **Student Profiles** | Hidden | Read | Read | Read + Edit | Members see a graduate's e-mail only if the graduate allows questions |
| **Personal Workspace** (`/profile`, `/me`) | Redirect `/login` | Own Profile, My Applications, Matched Jobs | + My Authored Bulletins | + Founder/Admin Audit & `/admin` Link | Protected by `requireAuth`; matches user's skills & department to active jobs |
| **Application Ledger** (`/applications`) | Login Prompt (`401`) | Own Applications + Withdraw | Review All Candidates | Full Control | `alumni` can only read/withdraw own applications |
| **Admin Control Center** (`/admin`) | Redirect `/login` | `403` | `403` | Full RBAC, Data & Date Manipulation + Error Logs | Protected by `requireAuth + requireAdmin` (`AdminController.js`) |

### 4. Seeded / Provisioned Test Accounts
Passwords of these local sample accounts are set in [`UserSeeder.js`](./server/database/seeders/UserSeeder.js). They exist only in a database filled with `npm run db:seed`; never create them on the live server.

| Account Email | System Role (`users.role`) | Notes |
| :--- | :---: | :--- |
| `admin@alumni.edu` | `admin` | Örnek yönetici hesabı (Mezun Ofisi) |
| `ahmet@alumni.edu` | `alumni` | Seeded Alumni account (own applications & profile access) |
| `ogrenci@alumni.edu` | `student` | Seeded test student (`npm run db:seed`) |

---

## 🗄️ Database Architecture & Schema (PostgreSQL — Selected Model)

### 🏆 Database Architecture Selection: Why PostgreSQL? (Evaluation vs. MongoDB & MySQL)

In designing the data persistence layer for the **Alumni Tracker**, three primary database architectures were critically evaluated: **MongoDB (NoSQL Document Store)**, **MySQL (Traditional RDBMS)**, and **PostgreSQL (Advanced Object-Relational DBMS)**.

> 📘 **Full Data Design Specification:** For complete Entity-Relationship models (CDM & LDM), 3NF normalization, comprehensive Data Dictionary, and production-ready PostgreSQL DDL with GIN indexes, see the companion document: [**Data Design Documentation (`DDD.md`)**](./DDD.md).

| Evaluation Criteria | NoSQL (MongoDB) | MySQL (RDBMS) | PostgreSQL (Selected 🥇) |
| :--- | :--- | :--- | :--- |
| **Relational Integrity (ACID)** | ⚠️ Weak / Manual (Requires application-level joins or duplicate data) | ✅ Strong (Foreign keys, cascade operations) | 🏆 **Superior** (Strict referential integrity, table constraints, transactional reliability) |
| **Semi-Structured Data (JSON)** | ✅ Native BSON document model | ⚠️ Basic JSON support (Limited indexing, no GIN) | 🏆 **Best-of-Both-Worlds** (Native **`JSONB`** binary storage with **GIN** indexing for fast attribute querying) |
| **Complex Queries & Filtering** | ⚠️ Complex pipeline aggregation required for multi-collection joins | ✅ Standard SQL `JOIN` | 🏆 **Advanced SQL Engine** (Window functions, CTEs, multi-column compound filtering, full-text search) |
| **Search Capabilities** | ⚠️ Text index requires Atlas Search or external ElasticSearch | ⚠️ Basic `LIKE` & rudimentary FULLTEXT | 🏆 **Native Full-Text Search** (`tsvector` & `tsquery` for searching alumni by bio, role, or company) |
| **Node.js & Docker Ecosystem** | ✅ Mongoose ODM | ✅ mysql2 / Sequelize | 🏆 **First-Class** (Native Docker `postgres:alpine` container, exceptional Prisma ORM & `pg` connection pooling) |
| **Decision** | ❌ Excluded (High risk of orphaned alumni data) | ❌ Excluded (Less flexible with semi-structured fields) | **✅ SELECTED**: Best fit for academic & career directory systems |

#### Key Justifications for PostgreSQL:
1. **Strict Academic & Identity Integrity:** An alumni platform inherently demands strict relational consistency. A user account maps to student IDs, degrees, departments, and announcement publications. PostgreSQL guarantees referential integrity (`ON DELETE CASCADE`, `FOREIGN KEY`, `UNIQUE`), eliminating orphaned records.
2. **Hybrid Relational + NoSQL Capabilities via `JSONB`:** PostgreSQL enables storing flexible, dynamic data (e.g. `skills: ["Node.js", "Docker", "PostgreSQL"]`, dynamic social links, custom profile attributes) in binary JSON format while maintaining strict table schemas for critical fields.
3. **Advanced Filtering & Directory Search:** Querying alumni by department, graduation year, employer, and skills is accelerated by PostgreSQL's compound B-Tree and GIN indexes.
4. **Seamless Docker & Express Integration:** PostgreSQL runs seamlessly in Docker Compose alongside the Express backend with persistent volume mounting and zero external cloud dependency for local development.

---

### 📊 Relational Entity-Relationship (ER) Schema

```mermaid
erDiagram
    USERS ||--|| ALUMNI_PROFILES : "has profile (1:1)"
    USERS ||--o{ ANNOUNCEMENTS : "authors (1:N)"
    USERS ||--o{ APPLICATIONS : "applies (1:N)"
    JOB_POSTINGS ||--o{ APPLICATIONS : "receives (1:N)"
    EMAIL_VERIFICATIONS }o--o| USERS : "OTP for e-mail (by address)"

    USERS {
        UUID id PK "gen_random_uuid()"
        VARCHAR(255) email UK "unique on LOWER(email)"
        VARCHAR(255) password_hash "bcrypt via pgcrypto crypt()"
        VARCHAR(50) role "student | alumni | coordinator | admin (default alumni)"
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    ALUMNI_PROFILES {
        UUID id PK
        UUID user_id FK,UK "-> USERS(id) ON DELETE CASCADE"
        VARCHAR(50) student_id UK
        VARCHAR(150) full_name
        VARCHAR(100) department
        INTEGER graduation_year "1950-2100"
        VARCHAR(50) degree "Associate | Bachelor | Master | PhD"
        VARCHAR(150) current_company
        VARCHAR(100) job_title
        VARCHAR(100) city
        VARCHAR(100) country "default Turkey"
        VARCHAR(255) linkedin_url
        VARCHAR(50) phone
        TEXT bio
        JSONB skills "array, GIN index"
        VARCHAR(500) avatar_url "migration 004"
        BOOLEAN open_to_questions "migration 005"
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    ANNOUNCEMENTS {
        SERIAL id PK
        UUID author_id FK "-> USERS(id) ON DELETE RESTRICT"
        VARCHAR(255) title
        TEXT content
        VARCHAR(50) category "Career | Event | Academic | General | Networking"
        VARCHAR(20) priority "low | medium | high | urgent"
        VARCHAR(20) status "draft | published | archived"
        VARCHAR(100) target_audience
        BOOLEAN pinned
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    JOB_POSTINGS {
        UUID id PK
        VARCHAR(120) title
        VARCHAR(150) company_name
        VARCHAR(100) department
        VARCHAR(100) location
        VARCHAR(50) employment_type "Full-time | Part-time | Contract | Internship | Freelance"
        VARCHAR(50) work_mode "On-site | Hybrid | Remote"
        VARCHAR(50) experience_level "Entry-Level ... Executive"
        VARCHAR(100) salary_range
        NUMERIC min_wage_multiplier
        VARCHAR(100) process_duration
        TEXT description
        TEXT requirements
        JSONB skills
        VARCHAR(255) application_url
        VARCHAR(255) contact_email
        DATE deadline
        VARCHAR(20) status "draft | active | closed | archived"
        INTEGER views_count
        TIMESTAMPTZ created_at
        TIMESTAMPTZ updated_at
    }

    APPLICATIONS {
        UUID id PK
        UUID job_id FK "-> JOB_POSTINGS(id) ON DELETE CASCADE"
        UUID applicant_id FK "-> USERS(id) ON DELETE CASCADE"
        VARCHAR(255) resume_url
        TEXT cover_letter
        VARCHAR(30) status "submitted ... accepted | withdrawn"
        TEXT notes
        TIMESTAMPTZ applied_at
        TIMESTAMPTZ updated_at
    }

    EMAIL_VERIFICATIONS {
        VARCHAR email PK "registration / reset OTP"
        VARCHAR(6) code
        INTEGER attempts
        TIMESTAMPTZ expires_at
        TIMESTAMPTZ created_at
    }
```

---

## 📡 API Endpoints

### 📘 Swagger API Documentation

To interactively explore, test, and view schemas for all API endpoints, use **Swagger UI**:

| Resource | URL | Description |
| :--- | :--- | :--- |
| **Swagger UI** | [`/api/swagger`](http://localhost:5000/api/swagger) | Interactive API documentation — Test directly with "Try it out" |
| **Swagger JSON** | [`/api/swagger.json`](http://localhost:5000/api/swagger.json) | OpenAPI 3.0 specification in raw JSON format |

> **💡 Tip:** Click the **"Try it out"** button next to any endpoint in Swagger UI to dispatch live API requests straight from your browser.

#### Testing Steps via Swagger UI
1. Open [`http://localhost:5000/api/swagger`](http://localhost:5000/api/swagger) in your browser.
2. Expand the endpoint you want to test.
3. Click the **"Try it out"** button.
4. Fill in any required request body or path parameters.
5. Click the **"Execute"** button.
6. Inspect the live response code, headers, and body.

### Health Check
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Comprehensive server diagnostics telemetry (CPU, memory, OS, runtime info) |

### Authentication, Sessions & Admin APIs
| Method | Endpoint | Access / Guard | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/users/register/send-code` | Public (`admin` blocked `403`) | Issue 6-digit OTP (`email_verifications`) and send via Mailtrap Email API |
| `POST` | `/api/users/register` | Public (OTP required, `admin` blocked `403`) | Verify 6-digit OTP, hash password with `pgcrypto`, create account & issue session cookie |
| `POST` | `/api/users/forgot-password` | Public (Any User) | Issue 6-digit password reset OTP and send reset email via Mailtrap API |
| `POST` | `/api/users/reset-password` | Public (OTP required) | Verify 6-digit reset OTP and update `users.password_hash` via `pgcrypto` |
| `POST` | `/api/users/me/email-code` | Signed-in member | E-mail a 6-digit code to a new address; `PATCH /api/users/:id` changes `email` only with that `emailCode` (admins excepted) |
| `GET` | `/api/auth/providers` | Public | Report Google & GitHub OAuth 2.0 readiness and callback URLs |
| `GET` | `/auth/google` & `/auth/google/callback` | Public (OAuth 2.0) | Sign in or auto-provision alumni account via Google OAuth 2.0 (`alumni_session`) |
| `GET` | `/auth/github` & `/auth/github/callback` | Public (OAuth 2.0) | Sign in or auto-provision alumni account via GitHub OAuth 2.0 (`alumni_session`) |
| `POST` | `/api/users/login` | Public | Verify credentials (`crypt`), issue `alumni_session` cookie & Bearer token |
| `POST` | `/api/users/logout` | Public | Clear `alumni_session` cookie (`Max-Age=0`) |
| `GET` | `/api/users/me` | Authenticated | Return current user DTO & role-scoped navigation menu |
| `GET` | `/api/users/navigation` | Public (Session-Aware) | Return role-specific navbar links (`guest`, `student`, `alumni`, `coordinator`, `admin`) |
| `GET` | `/api/admin/overview` | `requireAuth + requireAdmin` | Real-time aggregate counts across users, announcements, jobs & applications |
| `PATCH` | `/api/admin/users/:id/role` | `requireAuth + requireAdmin` | Assign `student`, `alumni`, `coordinator`, or `admin` role in PostgreSQL |
| `PATCH` | `/api/admin/dates/:resource/:id` | `requireAuth + requireAdmin` | Admin manipulation of timestamps/deadlines (`announcements`, `jobs`, `applications`, `users`) |
| `GET` | `/api/admin/logs` | `requireAuth + requireAdmin` | Read latest 50 security & HTTP error entries from `server/logs/error.logs` |
| `GET` | `/api/admin/mail/status` | `requireAuth + requireAdmin` | Inspect Mailtrap API provider mode (`sandbox`/`live`), endpoint, and configuration readiness |
| `POST` | `/api/admin/mail/test` | `requireAuth + requireAdmin` | Send diagnostic test email through the Mailtrap Email API provider |

### Users (CRUD)
| Method | Endpoint | Description | Accepted Formats |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users` | List all alumni users | — |
| `GET` | `/api/users/:id` | Fetch single user by ID | — |
| `POST` | `/api/users` | Create new alumni user | JSON, form-data, x-www-form-urlencoded |
| `PUT` | `/api/users/:id` | Fully update user (all fields required) | JSON, form-data, x-www-form-urlencoded |
| `PATCH` | `/api/users/:id` | Partially update user (selective fields) | JSON, form-data, x-www-form-urlencoded |
| `DELETE` | `/api/users/:id` | Delete user record by ID | — |

### Announcements (CRUD - REST API)
| Method | Endpoint | Description | Accepted Formats |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/announcements` | List all announcements (supports `query`, `category`, `status`, `priority`) | — |
| `GET` | `/api/announcements/:id`| Fetch single announcement by ID | — |
| `POST` | `/api/announcements` | Create new announcement | JSON, form-data, x-www-form-urlencoded |
| `PUT` | `/api/announcements/:id`| Fully update announcement (title & content required) | JSON, form-data, x-www-form-urlencoded |
| `PATCH` | `/api/announcements/:id`| Partially update announcement fields | JSON, form-data, x-www-form-urlencoded |
| `DELETE` | `/api/announcements/:id`| Delete announcement record by ID | — |

### Job Postings (Direct REST API)
| Method | Endpoint | Description | Accepted Formats |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/jobs` | List all active job postings (supports `query`, `department`, `workMode`, `employmentType`) | — |
| `GET` | `/api/jobs/:id` | Fetch single job posting by ID | — |
| `POST` | `/api/jobs` | Publish a new job vacancy (requires `posterId`, `title`, `companyName`) | JSON, form-data, x-www-form-urlencoded |
| `PUT` | `/api/jobs/:id` | Fully update job posting (all required fields) | JSON, form-data, x-www-form-urlencoded |
| `PATCH` | `/api/jobs/:id` | Partially update job posting fields | JSON, form-data, x-www-form-urlencoded |
| `DELETE` | `/api/jobs/:id` | Delete job posting by ID | — |
| `POST` | `/api/jobs/:id/apply` | Submit job application | JSON, form-data, x-www-form-urlencoded |

### Applications (Direct REST API)
| Method | Endpoint | Description | Accepted Formats |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/applications` | List all candidate applications (supports `query`, `status`, `jobId`, `applicantId`) | — |
| `GET` | `/api/applications/:id` | Fetch single application details with applicant & job info | — |
| `POST` | `/api/applications` | Submit application (requires `jobId`, `applicantId`) | JSON, form-data, x-www-form-urlencoded |
| `PUT` | `/api/applications/:id` | Fully update application status and recruiter evaluation notes | JSON, form-data, x-www-form-urlencoded |
| `PATCH` | `/api/applications/:id` | Partially update status or notes | JSON, form-data, x-www-form-urlencoded |
| `DELETE` | `/api/applications/:id` | Withdraw application by ID | — |

### Relational Nested Sub-Resource Routes (Parent-Child Hierarchy)
| Method | Endpoint | Relational Scope | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users/:userId/jobs` | `User 1:N JobPosting` | List all job postings authored by specific alumnus (`:userId`) |
| `POST` | `/api/users/:userId/jobs` | `User 1:N JobPosting` | Publish job vacancy automatically scoped to `:userId` as recruiter |
| `GET` | `/api/users/:userId/jobs/:id` | `User 1:N JobPosting` | Fetch specific job vacancy authored by `:userId` (enforces ownership) |
| `PUT` | `/api/users/:userId/jobs/:id` | `User 1:N JobPosting` | Fully update job vacancy owned by `:userId` |
| `PATCH` | `/api/users/:userId/jobs/:id` | `User 1:N JobPosting` | Partially update job vacancy owned by `:userId` |
| `DELETE` | `/api/users/:userId/jobs/:id` | `User 1:N JobPosting` | Delete job vacancy owned by `:userId` |
| `GET` | `/api/users/:userId/applications` | `User 1:N Application` | List all applications submitted by candidate alumnus (`:userId`) |
| `GET` | `/api/users/:userId/applications/:id` | `User 1:N Application` | Fetch single application submitted by alumnus (`:userId`) |
| `DELETE` | `/api/users/:userId/applications/:id` | `User 1:N Application` | Withdraw application submitted by candidate alumnus (`:userId`) |
| `GET` | `/api/jobs/:jobId/applications` | `JobPosting 1:N Application` | List all candidate applications received for job `:jobId` |
| `POST` | `/api/jobs/:jobId/applications` | `JobPosting 1:N Application` | Submit application scoped directly to job `:jobId` |
| `GET` | `/api/jobs/:jobId/applications/:id` | `JobPosting 1:N Application` | Fetch single candidate application for job `:jobId` |
| `PUT` | `/api/jobs/:jobId/applications/:id` | `JobPosting 1:N Application` | Update review status and notes for job `:jobId` applicant |
| `PATCH` | `/api/jobs/:jobId/applications/:id` | `JobPosting 1:N Application` | Partial status mutation for job `:jobId` applicant |
| `DELETE` | `/api/jobs/:jobId/applications/:id` | `JobPosting 1:N Application` | Remove application from job `:jobId` |
| `GET` | `/api/users/:userId/announcements` | `User 1:N Announcement` | List all bulletins authored by specific alumnus (`:userId`) |
| `POST` | `/api/users/:userId/announcements` | `User 1:N Announcement` | Publish bulletin automatically authored by `:userId` |
| `GET` | `/api/users/:userId/profile` | `User 1:1 AlumniProfile` | Retrieve singular alumni profile record linked to `:userId` |

### Web Career Board Management & Views
| Method | Endpoint | Description | Layer |
| :--- | :--- | :--- | :--- |
| `GET` | `/jobs` | Interactive Career Board & Job Listing Dashboard | View Layer |
| `GET` | `/jobs/create` | Standalone HTML form view to author a new job opening | View Layer |
| `POST` | `/jobs` | Submit form to create a job opening (redirects to `/jobs`) | Controller |
| `GET` | `/jobs/:id` | Comprehensive job detail card view with application triggers | View Layer |
| `GET` | `/jobs/:id/edit` | Pre-populated HTML form view to modify job opening | View Layer |
| `POST` | `/jobs/:id/update` | Submit form to update job posting (redirects to `/jobs/:id`) | Controller |
| `POST` | `/jobs/:id/delete` | Submit form to delete job posting (redirects to `/jobs`) | Controller |
| `GET` | `/users/:userId/jobs` | **Nested** HTML view displaying all vacancies posted by specific alumnus | View Layer |

### Web Applications Management & Views
| Method | Endpoint | Description | Layer |
| :--- | :--- | :--- | :--- |
| `GET` | `/applications` | Candidate Applications Management Dashboard | View Layer |
| `GET` | `/applications/:id` | Detailed candidate application review card with recruiter actions | View Layer |
| `GET` | `/jobs/:jobId/applications` | **Nested** candidate applications received for job `:jobId` | View Layer |
| `GET` | `/jobs/:jobId/apply` | **Nested** HTML application submission form for job `:jobId` | View Layer |
| `POST` | `/jobs/:jobId/apply` | **Nested** form submission action applying for job `:jobId` | Controller |
| `GET` | `/users/:userId/applications` | **Nested** portal view for alumnus tracking their submitted applications | View Layer |

### Web Announcement Management & Views
| Method | Endpoint | Description | Layer |
| :--- | :--- | :--- | :--- |
| `GET` | `/announcements` | Interactive Announcement Management Dashboard & Interface (`announcements.html`) | View Layer |
| `GET` | `/announcements/create` | Standalone HTML form view to author a new announcement | View Layer |
| `POST` | `/announcements` | Submit form to create an announcement (redirects to `/announcements`) | Controller |
| `GET` | `/announcements/:id` | Detailed presentation card view for a single announcement | View Layer |
| `GET` | `/announcements/:id/edit` | Pre-populated HTML form view to modify an announcement | View Layer |
| `POST` | `/announcements/:id/update` | Submit form to update an announcement (redirects to `/announcements/:id`) | Controller |
| `POST` | `/announcements/:id/delete` | Submit form to delete an announcement (redirects to `/announcements`) | Controller |

### Utility
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/hello/:name` | Returns greeting message: `Hello,{name}!` |
| `GET` | `/sum/:num1/:num2` | Returns sum of two numbers |

### Pages & Workspaces (View Layer)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Home / Landing page (`index.html`) |
| `GET` | `/about` | Public | About page (`about.html`) |
| `GET` | `/alumni` (`/users`) | Public | Alumni directory & role-aware actions (`alumni.html`) |
| `GET` | `/register` | Public | User registration form (`register.html`) |
| `GET` | `/login` | Public | Login & active session view (`login.html`) |
| `GET` | `/logout` | Public | Clears `alumni_session` cookie and redirects to `/login?loggedOut=1` |
| `GET` | `/profile` (`/me`) | `requireAuth` | Personal user workspace (`profile.html`) |
| `GET` | `/academics` | Public | YBS academic staff (`academics.html`); data from `/api/academics` |
| `GET` | `/admin` | `requireAuth + requireAdmin` | Admin Control Center (`admin.html`) |
| `GET` | `/jobs` | Career Board & Job Opportunities (`/jobs`) |
| `GET` | `/announcements` | Announcement Management Interface (`announcements.html`) |
| `GET` | `/api/swagger` | Interactive Swagger UI portal |

### Example API Requests

#### 1. Direct Routes Examples (Alumni Users & Global Jobs)

* **List All Alumni (Direct):**
  ```bash
  curl http://localhost:5000/api/users
  ```

* **Create New User (Direct):**
  ```bash
  curl -X POST http://localhost:5000/api/users \
    -H "Content-Type: application/json" \
    -d '{"name":"Ali Vural","email":"ali@alumni.edu","graduationYear":2023,"department":"Software Engineering","company":"SAP","role":"Backend Developer"}'
  ```

* **List All Active Jobs (Direct):**
  ```bash
  curl http://localhost:5000/api/jobs
  ```

* **Filter Jobs by Work Mode & Department (Direct):**
  ```bash
  curl "http://localhost:5000/api/jobs?workMode=Remote&department=Engineering"
  ```

* **Create New Job Posting (Direct):**
  ```bash
  curl -X POST http://localhost:5000/api/jobs \
    -H "Content-Type: application/json" \
    -d '{
      "posterId": "1",
      "title": "Cloud Solutions Architect",
      "companyName": "Amazon Web Services",
      "location": "Istanbul / Remote",
      "employmentType": "Full-time",
      "workMode": "Remote",
      "salaryRange": "$85,000 - $110,000",
      "skills": ["AWS", "Docker", "Terraform", "Node.js"],
      "description": "Leading cloud migration and infrastructure design for enterprise clients."
    }'
  ```

#### 2. Nested Sub-Resource Routes Examples (User-Scoped)

* **List Jobs Posted by Specific Alumnus (Nested):**
  ```bash
  curl http://localhost:5000/api/users/1/jobs
  ```

* **Post a Job as a Specific Alumnus (Nested — Auto-assigns posterId):**
  ```bash
  curl -X POST http://localhost:5000/api/users/1/jobs \
    -H "Content-Type: application/json" \
    -d '{
      "title": "Junior Data Analyst",
      "companyName": "Trendyol Group",
      "location": "Istanbul",
      "employmentType": "Full-time",
      "workMode": "Hybrid",
      "skills": ["SQL", "Python", "PowerBI"],
      "description": "Looking for a proactive data enthusiast to join our Marketplace Insights squad."
    }'
  ```

* **Fetch Specific Job Owned by Alumnus (Nested — Enforces Ownership):**
  ```bash
  curl http://localhost:5000/api/users/1/jobs/101
  ```

* **List Announcements Authored by Alumnus (Nested):**
  ```bash
  curl http://localhost:5000/api/users/1/announcements
  ```

* **Fetch Single Alumnus Profile (Nested):**
  ```bash
  curl http://localhost:5000/api/users/1/profile
  ```

#### 3. Applications API Examples (Direct & Nested)

* **List All Candidate Applications (Direct):**
  ```bash
  curl http://localhost:5000/api/applications
  ```

* **Filter Applications by Status (Direct):**
  ```bash
  curl "http://localhost:5000/api/applications?status=shortlisted"
  ```

* **Submit Application directly to a Job (Nested under Job):**
  ```bash
  curl -X POST http://localhost:5000/api/jobs/JOB_UUID_HERE/applications \
    -H "Content-Type: application/json" \
    -d '{
      "applicantId": "USER_UUID_HERE",
      "resumeUrl": "https://storage.alumni.edu/resumes/alumnus-cv.pdf",
      "coverLetter": "Excited to apply for this vacancy with my cloud architecture experience from IU."
    }'
  ```

* **List Applications received for a Job (Nested under Job):**
  ```bash
  curl http://localhost:5000/api/jobs/JOB_UUID_HERE/applications
  ```

* **List Applications submitted by an Alumnus (Nested under User):**
  ```bash
  curl http://localhost:5000/api/users/USER_UUID_HERE/applications
  ```

* **Update Candidate Status by Recruiter (Direct or Nested):**
  ```bash
  curl -X PATCH http://localhost:5000/api/applications/APP_UUID_HERE \
    -H "Content-Type: application/json" \
    -d '{
      "status": "interview_scheduled",
      "notes": "Technical screening scheduled for Friday at 14:00."
    }'
  ```

* **Withdraw Application (Direct or Nested):**
  ```bash
  curl -X DELETE http://localhost:5000/api/applications/APP_UUID_HERE
  ```

---

## ⚡ Getting Started

### Prerequisites
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (includes Docker Engine & Docker Compose)
- [Git](https://git-scm.com/)

### 1. Clone & Configure Environment
```bash
git clone https://github.com/mehmetrasid0/Alumni.git
cd Alumni
```

Ortam değişkenlerini hazırlamak için GitHub'da paylaşılan `env.example` (veya `.env.example`) şablonunu kopyalayarak `server/.env` dosyasını oluşturun:
```bash
# Windows (PowerShell / CMD):
copy env.example server\.env

# macOS / Linux:
cp env.example server/.env
```

> **🔒 Güvenlik Notu:** Gerçek parolaları ve gizli anahtarları içeren `.env` dosyası `.gitignore` ile gizlenmiştir ve repoya dahil edilmez. Değer şablonu ise GitHub üzerinde herkese açık olarak [`env.example`](./env.example) ve [`.env.example`](./.env.example) adıyla yer almaktadır.


### 2. Run with Docker Compose (Auto-Start)
You can start Docker Desktop and spin up the container with one click:
- **Windows Batch**: Double-click `docker-start.bat`
- **PowerShell**: `./docker-start.ps1`
- **Command Line**:
```bash
docker compose up -d --build
```

### 3. Service Endpoints
- **Application Portal**: [http://localhost:5000](http://localhost:5000)
- **Career Board (Jobs UI)**: [http://localhost:5000/jobs](http://localhost:5000/jobs)
- **Candidate Applications**: [http://localhost:5000/applications](http://localhost:5000/applications)
- **Announcement Management**: [http://localhost:5000/announcements](http://localhost:5000/announcements)
- **Alumni Web Directory**: [http://localhost:5000/users](http://localhost:5000/users) (or `/alumni`)
- **Generic 404 Error View**: [http://localhost:5000/404](http://localhost:5000/404) — Branded error template
- **Swagger UI**: [http://localhost:5000/api/swagger](http://localhost:5000/api/swagger) — Interactive API documentation
- **Swagger JSON**: [http://localhost:5000/api/swagger.json](http://localhost:5000/api/swagger.json)
- **Health Check Telemetry**: [http://localhost:5000/api/health](http://localhost:5000/api/health)
- **Diagnostic API 404 Test**: [http://localhost:5000/api/nonexistent-route](http://localhost:5000/api/nonexistent-route)
- **Diagnostic 500 Error Test**: [http://localhost:5000/api/trigger-500](http://localhost:5000/api/trigger-500)
- **Persistent Error Log**: [`server/logs/error.logs`](./server/logs/error.logs) — On-disk error history
- **PostgreSQL Database**: `localhost:5432` — Database: `alumni_db`, User: `postgres`, Schema: [`DDD.md`](./DDD.md)


### 4. Useful Commands
```bash
docker logs alumni          # View container logs & real-time terminal HTTP telemetry
docker logs -f alumni       # Follow live request logs
docker restart alumni       # Restart the container
docker compose down         # Stop and remove containers
```

> **💡 Live Reload & Error Persistence:** The `server/` directory is mounted as a volume. Code changes are automatically reflected inside the container thanks to **nodemon**, and errors logged by `server/middleware/logger.js` are immediately written to host file `server/logs/error.logs`.

### Alternative: Run Without Docker
```bash
cd server
npm install
npm run dev
```

### Production Deployment (DigitalOcean + https://iuybsmezunagi.com.tr)

Production runs on a single DigitalOcean droplet with `docker-compose.prod.yml`: **Caddy** (ports 80/443, automatic Let's Encrypt HTTPS) → **app** (`Dockerfile.prod`, runs migrations then `server.js`) → **db** (PostgreSQL 15). The database starts empty; the live site was filled with demo data once via `node database/seeders/DatabaseSeeder.js` (run inside the app container).

```bash
# 1) On a fresh Ubuntu droplet, as root: swap, Docker, firewall, clone, .env with random secrets, first build
curl -fsSL https://raw.githubusercontent.com/mehmetrasid0/Alumni/main/deploy/setup-droplet.sh -o setup-droplet.sh
bash setup-droplet.sh

# 2) After the A records for iuybsmezunagi.com.tr and www point at the droplet IP: switch to HTTPS
bash /opt/alumni/deploy/set-domain.sh iuybsmezunagi.com.tr

# 3) E-mail (Mailtrap Email API over HTTPS; DigitalOcean blocks outbound SMTP ports)
bash /opt/alumni/deploy/set-mailtrap.sh

# 4) Social sign-in (GitHub / Google OAuth apps); unconfigured buttons stay hidden
bash /opt/alumni/deploy/set-oauth.sh

# 5) Nightly database backup (03:30 UTC, keeps 7 days in /root/backups)
cp /opt/alumni/deploy/backup-db.sh /root/backup-db.sh
echo '30 3 * * * root /root/backup-db.sh' > /etc/cron.d/alumni-backup

# 6) Later updates
bash /opt/alumni/deploy/update.sh
```

Secrets and API keys live only in `/opt/alumni/.env` on the server (template: [`deploy/.env.production.example`](./deploy/.env.production.example)); the scripts above ask for them with hidden prompts. OAuth callback URLs: `https://iuybsmezunagi.com.tr/auth/google/callback` and `https://iuybsmezunagi.com.tr/auth/github/callback`.

---

## 🗺️ Roadmap & Weekly Milestones

- [x] **Phase 1 (W1): Environment & Architecture Setup** *(Completed)*
  - Git repository, `.gitignore`, and initial README documentation.
  - Node.js 18 Alpine `Dockerfile` and `docker-compose.yml` configuration.
  - Express.js HTTP backend server with foundational utility routes (`/hello`, `/sum`).
- [x] **Phase 2 (W2): View Layer & Core Web UI** *(Completed)*
  - Application landing page with hero greeting, live counters, and feature cards (`index.html`).
  - Institutional about page with academic context, mission, and developer bio (`about.html`).
  - Responsive global design system with custom CSS properties (`css/style.css`).
- [x] **Phase 3 (W3): RESTful API, Health Telemetry & Swagger UI** *(Completed)*
  - Users CRUD operations (`GET`, `POST`, `PUT`, `PATCH`, `DELETE /api/users`).
  - `multer` integration for `multipart/form-data` and URL-encoded payload handling.
  - Server CPU, RAM, OS, and uptime telemetry endpoint (`/api/health`).
  - OpenAPI 3.0 specification and interactive Swagger UI documentation (`/api/swagger`).
  - Interactive alumni dashboard with real-time search, filters, and modal form (`alumni.html`).
- [x] **Phase 4 (W4): MVC Architecture & Postman Test Suite** *(Completed)*
  - Formal Model-View-Controller (MVC) architectural analysis and detailed technical documentation.
  - Comprehensive directory, folder, and file mapping matrix with explicit MVC role tags.
  - Mermaid end-to-end request-response sequence diagrams.
  - Postman API test collection containing 14 automated requests.
  - Blueprint for modular MVC directory scaling.
- [x] **Phase 5 (W5): Database Persistence (PostgreSQL) & Data Provisioning Suite** *(Completed)*
  - PostgreSQL database connection pool (`pg.Pool`) with normalized `users`, `alumni_profiles`, and `announcements` tables.
  - Full CRUD integration across REST API endpoints (`/api/users`, `/api/announcements`) and web routes (`/users`, `/announcements`).
  - Enterprise Factory and Seeder suite (`server/database/factories`, `server/database/seeders`) with GIN index skills querying.
  - Password hashing with salted bcrypt work factor 10.
- [x] **Phase 6 (W6): Decoupled M:N Career Architecture & Application Ledger** *(Completed)*
  - Pure Many-to-Many candidate application architecture (`applications` associative entity).
  - Version-controlled migration `003_create_applications_table.sql` with unique candidate constraints.
  - Career Board UI (`/jobs`) and Candidate Application Ledger (`/applications`) with status progression.
  - Synchronized `DDD.md` and database schemas.
- [x] **Phase 7 (W7 - This Week): Job Domain Rules, Enterprise Middleware Suite & Error Guardians** *(Completed ⭐)*
  - Modernized Job Posting domain constraints (120 char title limit, required company, optional city & description, average minimum wage multiplier, recruitment process duration).
  - Terminal HTTP Logger Middleware (`server/middleware/logger.js`) in format `<time> <method> <route> <res-type> <duration>`.
  - Persistent Error Ledger (`server/logs/error.logs`) automatically capturing 4xx/5xx requests with stack traces and reasons.
  - 404 Guardian Middleware (`server/middleware/notFoundGuardian.js`) with API JSON reasons and browser `/404` redirection.
  - 5xx Server Error Guardian Middleware (`server/middleware/serverErrorGuardian.js`) with exception handling and fallback modal.
  - Branded Generic 404 Error Page (`server/public/404.html`) and In-Site Error Guardian Modal (`server/public/index.html`).
- [x] **Phase 8 (W8 - Current): Authentication, RBAC Middleware, Admin Panel & Role-Specific UI** *(Completed ⭐)*
  - Registration (`/register`), login (`/login`), and logout (`/logout`) with signed `HttpOnly` session cookies, Bearer token support, and PostgreSQL `pgcrypto` credential checks.
  - Reusable Express authorization guards (`requireAuth`, `requireRole`, `requireAdmin`, `requireStaff`, `requireOwnership`, `preventRoleEscalation`).
  - Admin Control Center (`/admin`) for RBAC role assignment, entity & date/deadline manipulation, and `server/logs/error.logs` inspection.
  - Dynamic role-based top navigation (`GET /api/users/navigation`, `auth-nav.js`) and protected Personal Workspace (`/profile`).
  - **Mailtrap API Mailing Service** (`server/services/mailService.js`) supporting Sandbox & Live Sending endpoints with non-blocking notifications and admin diagnostic routes.
- [ ] **Phase 9 (W9): Analytics Export (CSV/PDF) & Cloud Deployment**
  - [x] Export alumni and applicant records (CSV and PDF formats): `server/services/exportService.js`, `server/controllers/ExportController.js`, `server/routes/exportRoutes.js`, mounted at `/api/exports` behind `requireAuth` + `requireStaff`. CSV is UTF-8 with BOM (optional `?delimiter=semicolon` for Turkish Excel) and guards against formula injection; PDF is a landscape A4 table rendered with `pdfkit` and bundled DejaVu Sans fonts (`server/assets/fonts/`) so Turkish characters print correctly. Admin panel has "CSV İndir" / "PDF İndir" buttons on the users and applications tabs that pass the current search term.
  - Automated CI/CD deployment and production HTTPS configuration.

---

## 🤝 Contributing

This is a university course project. Contributions are welcome for learning purposes.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

---

## 👤 Author

**Mehmet Raşid Ünlüel** — Istanbul University, Management Information Systems (YBS), 3rd Year

- GitHub: [@mehmetrasid0](https://github.com/mehmetrasid0)

---

<p align="center">
  Made with ❤️ for Web Programming Course — 2026
</p>
