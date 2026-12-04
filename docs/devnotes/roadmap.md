# MERN Handbook — Development Roadmap

## Development Philosophy

MERN Handbook will be developed using a frontend-first approach.

The initial development phases will focus on establishing the application structure, designing the user experience, implementing frontend functionality, and simulating application data.

Once the frontend workflows are established, backend development will introduce authentication, REST APIs, PostgreSQL integration, and persistent user data.

Development will prioritize incremental implementation, maintainable architecture, and a clear separation of concerns.

**Core principles:**

- Build and validate the user experience before connecting the backend.
- Use mock data to simulate application behavior during frontend development.
- Define TypeScript interfaces and data contracts before implementing API integrations.
- Keep business logic separate from UI components.
- Test individual features before moving to the next milestone.
- Avoid implementing future features prematurely.

---

# PHASE 0 — Planning and Application Design

**Goal:** Establish the application requirements, visual direction, and technical architecture.

### Requirements

- [ ] Finalize application features and user permissions.
- [ ] Define guest, authenticated user, and administrator experiences.
- [ ] Establish the distinction between Study Mode and Test Mode.
- [ ] Define the Leitner progression rules for Study Mode.
- [ ] Define the Test Mode workflow and timer behavior.
- [ ] Establish initial dashboard metrics.
- [ ] Identify administrator content management requirements.

### Design

- [ ] Establish the application's visual identity.
- [ ] Define typography, colors, spacing, and reusable design tokens.
- [ ] Create wireframes for all primary pages.
- [ ] Design responsive layouts for desktop, tablet, and mobile.
- [ ] Design navigation for guest and authenticated experiences.
- [ ] Design reusable components and UI patterns.

### Architecture

- [ ] Establish the frontend folder structure.
- [ ] Establish the planned backend folder structure.
- [ ] Define primary TypeScript interfaces.
- [ ] Define the application's data relationships.
- [ ] Establish naming conventions and coding standards.
- [ ] Initialize GitHub repository.
- [ ] Create README.md, ROADMAP.md, and CLAUDE.md.

---

# PHASE 1 — Frontend Initialization and Foundations

**Goal:** Establish a functional frontend application with consistent architecture and reusable components.

### Project Setup

- [ ] Initialize React + TypeScript using Vite.
- [ ] Configure React Router.
- [ ] Establish the frontend directory structure.
- [ ] Configure environment variables.
- [ ] Configure Tailwind CSS.
- [ ] Establish global styles and design tokens.
- [ ] Configure ESLint and Prettier.
- [ ] Configure Vitest and React Testing Library.

### Application Structure

- [ ] Establish application entry points.
- [ ] Create shared layouts.
- [ ] Create guest navigation.
- [ ] Create authenticated navigation.
- [ ] Create administrator navigation.
- [ ] Establish route groups.
- [ ] Create reusable page layouts.
- [ ] Implement responsive navigation.

### Mock Data

- [ ] Create representative subject data.
- [ ] Create flashcard set data.
- [ ] Create flashcard question and answer data.
- [ ] Create sample users and roles.
- [ ] Create sample assessment history.
- [ ] Create sample Leitner progress.
- [ ] Create sample dashboard statistics.

---

# PHASE 2 — Guest Experience

**Goal:** Implement all public-facing pages and study functionality.

## Home Page

- [ ] Build landing page.
- [ ] Explain the application's purpose.
- [ ] Introduce the Leitner learning methodology.
- [ ] Explain the distinction between Study Mode and Test Mode.
- [ ] Add calls to action for studying and registration.
- [ ] Implement responsive layouts.

## Resources Page

- [ ] Create resource directory.
- [ ] Organize educational resources by category.
- [ ] Add documentation and tutorial links.
- [ ] Add software engineering job boards.
- [ ] Implement external navigation.
- [ ] Add resource filtering or search.

## Study Page

- [ ] Display available subjects.
- [ ] Display flashcard sets within each subject.
- [ ] Implement subject and set navigation.
- [ ] Display flashcard questions.
- [ ] Implement answer reveal functionality.
- [ ] Implement previous and next card navigation.
- [ ] Display card position within the set.
- [ ] Implement shuffled and sequential study options.
- [ ] Implement guest study sessions.

## Guest Leitner Experience

- [ ] Establish Leitner box progression rules.
- [ ] Implement card self-assessment.
- [ ] Simulate review scheduling.
- [ ] Display card progression.
- [ ] Implement due-card prioritization.
- [ ] Store temporary guest progress locally if desired.

**Note:** Guest progress should be temporary and separate from authenticated user progress.

---

# PHASE 3 — Authenticated Frontend Experience

**Goal:** Implement the complete authenticated user interface using mock data.

## Dashboard

- [ ] Create authenticated dashboard layout.
- [ ] Display overall assessment average.
- [ ] Display total questions assessed.
- [ ] Display strongest and weakest subjects.
- [ ] Display average scores by subject.
- [ ] Display average scores by flashcard set.
- [ ] Display recently completed tests.
- [ ] Display questions requiring additional attention.
- [ ] Display upcoming Leitner reviews.
- [ ] Create performance visualization components.
- [ ] Create dashboard loading, empty, and error states.

## Authenticated Study Mode

- [ ] Display all available subjects and flashcard sets.
- [ ] Display flat question-and-answer collections.
- [ ] Implement unrestricted card navigation.
- [ ] Implement answer reveal functionality.
- [ ] Implement Leitner-based study sessions.
- [ ] Display individual card progression.
- [ ] Display upcoming review dates.
- [ ] Separate Study Mode activity from test statistics.

## Authenticated Test Mode

Test Mode is an assessment experience independent of the Leitner system.

The user selects a flashcard set and completes an assessment consisting of its available cards in randomized order.

### Test Configuration

- [ ] Allow users to select a subject.
- [ ] Allow users to select a flashcard set.
- [ ] Display the number of questions in the assessment.
- [ ] Allow users to select a timer duration.
- [ ] Provide a default timer of 30 seconds per question.
- [ ] Support a configurable untimed option if desired.

### Assessment Experience

- [ ] Shuffle all eligible flashcards when starting a test.
- [ ] Display one question at a time.
- [ ] Display the current question number.
- [ ] Display the remaining time for the current question.
- [ ] Allow users to reveal the answer.
- [ ] Allow users to self-grade using the four-point scale.
- [ ] Prevent grading before revealing the answer.
- [ ] Allow users to navigate to the next question.
- [ ] Allow users to revisit previous questions before submission.
- [ ] Preserve responses when navigating between questions.
- [ ] Automatically handle unanswered questions when time expires.
- [ ] Display assessment completion and confirmation states.

### Timer Behavior

- [ ] Implement a configurable per-question timer.
- [ ] Use 30 seconds as the default.
- [ ] Allow the user to select a custom duration.
- [ ] Start the timer when a question becomes active.
- [ ] Stop the timer when the user advances.
- [ ] Automatically move forward when time expires.
- [ ] Prevent the timer from advancing multiple questions simultaneously.
- [ ] Ensure the timer cleans up correctly when leaving or restarting a session.

### Test Results

- [ ] Display completed assessment results.
- [ ] Display average self-assessment score.
- [ ] Display score distribution across grades 1–4.
- [ ] Display questions graded 1 or 2.
- [ ] Display questions graded 3 or 4.
- [ ] Display unanswered questions.
- [ ] Display time taken.
- [ ] Provide an option to review answers.
- [ ] Provide an option to retake the assessment.

**Important:** Test Mode must not update Leitner boxes or review scheduling. It records assessment performance separately.

---

# PHASE 4 — Administrator Frontend

**Goal:** Build the administrator interface and content management workflows using mock data.

## Administrator Dashboard

- [ ] Create administrator dashboard layout.
- [ ] Display total registered users.
- [ ] Display active users.
- [ ] Display total completed assessments.
- [ ] Display platform-wide average scores.
- [ ] Display popular subjects and flashcard sets.
- [ ] Display frequently missed questions.
- [ ] Display sample user improvement statistics.

## Subject Management

- [ ] Display all subjects.
- [ ] Create subjects.
- [ ] Edit subject details.
- [ ] Archive subjects.
- [ ] Manage publication status.

## Flashcard Set Management

- [ ] Display sets grouped by subject.
- [ ] Create new sets.
- [ ] Edit set details.
- [ ] Archive sets.
- [ ] Manage publication status.

## Flashcard Management

- [ ] Display cards within a selected set.
- [ ] Create flashcards.
- [ ] Edit questions and answers.
- [ ] Delete or archive flashcards.
- [ ] Support multiple cards per set.
- [ ] Validate required fields.
- [ ] Implement search and filtering.

## User Management

- [ ] Display registered users.
- [ ] Search and filter users.
- [ ] Display user profiles.
- [ ] Display individual user assessment history.
- [ ] Display individual learning statistics.
- [ ] Implement account status controls.
- [ ] Implement role management interfaces.

---

# PHASE 5 — Frontend Integration and Validation

**Goal:** Prepare the frontend for real backend integration.

### Data Architecture

- [ ] Finalize TypeScript interfaces.
- [ ] Define API request and response types.
- [ ] Separate mock data from application components.
- [ ] Establish centralized API service modules.
- [ ] Establish consistent error handling.
- [ ] Establish loading and empty states.
- [ ] Define pagination conventions.
- [ ] Define authentication state handling.

### Application Logic

- [ ] Move reusable business logic into dedicated functions and hooks.
- [ ] Separate test timer logic from presentation components.
- [ ] Separate Leitner calculations from UI components.
- [ ] Separate dashboard calculations from UI components.
- [ ] Validate all frontend workflows.
- [ ] Test route protection behavior with simulated roles.

### Testing

- [ ] Test guest navigation.
- [ ] Test subject and set navigation.
- [ ] Test flashcard navigation.
- [ ] Test Leitner progression.
- [ ] Test assessment shuffling.
- [ ] Test timer behavior and expiration.
- [ ] Test assessment scoring.
- [ ] Test question navigation and response persistence.
- [ ] Test dashboard calculations.
- [ ] Test administrator CRUD workflows.
- [ ] Test responsive layouts.

---

# PHASE 6 — Backend Initialization and Database Design

**Goal:** Introduce the backend and establish the relational database.

## Backend Setup

- [ ] Initialize Node.js + Express + TypeScript.
- [ ] Establish application and server entry points.
- [ ] Configure environment variables.
- [ ] Establish REST API routing.
- [ ] Implement centralized error handling.
- [ ] Implement request validation.
- [ ] Establish controller and service architecture.
- [ ] Configure CORS.
- [ ] Configure logging.

## PostgreSQL Setup

- [ ] Install and configure PostgreSQL.
- [ ] Create development database.
- [ ] Establish database connection using a PostgreSQL driver.
- [ ] Create database schema using SQL.
- [ ] Define primary and foreign keys.
- [ ] Define unique constraints.
- [ ] Define check constraints.
- [ ] Establish indexes.
- [ ] Create SQL migration files.
- [ ] Create seed scripts for initial learning content.

## SQL Practice Requirements

Database interactions should use raw SQL through a PostgreSQL driver such as `pg`.

Practice and implement:

- SELECT, INSERT, UPDATE, DELETE.
- WHERE, ORDER BY, LIMIT, OFFSET.
- INNER JOIN and LEFT JOIN.
- GROUP BY and HAVING.
- Aggregate functions such as AVG, COUNT, and SUM.
- Subqueries and common table expressions.
- Database transactions.
- Foreign keys and referential integrity.
- Indexing and query optimization.

---

# PHASE 7 — Authentication and Backend Authorization

**Goal:** Introduce persistent accounts and secure access.

- [ ] Implement registration endpoint.
- [ ] Implement login endpoint.
- [ ] Implement logout endpoint.
- [ ] Implement password hashing.
- [ ] Implement secure session management.
- [ ] Create authentication middleware.
- [ ] Create administrator authorization middleware.
- [ ] Implement user profile endpoints.
- [ ] Implement account status handling.
- [ ] Protect private user data.
- [ ] Prevent unauthorized role assignment.
- [ ] Implement frontend authentication integration.
- [ ] Implement protected frontend routes.

---

# PHASE 8 — Backend Content Management and Guest Integration

**Goal:** Replace frontend mock learning content with persistent database records.

### Subjects

- [ ] Implement subject CRUD endpoints.
- [ ] Implement published subject queries.
- [ ] Implement subject filtering.

### Flashcard Sets

- [ ] Implement set CRUD endpoints.
- [ ] Implement subject-to-set relationships.
- [ ] Implement published set queries.

### Flashcards

- [ ] Implement flashcard CRUD endpoints.
- [ ] Implement set-to-flashcard relationships.
- [ ] Implement published card queries.
- [ ] Implement shuffled card retrieval.

### Resources

- [ ] Implement resource data storage.
- [ ] Implement resource retrieval.
- [ ] Implement resource management endpoints.

### Integration

- [ ] Replace subject mock data with API calls.
- [ ] Replace flashcard set mock data with API calls.
- [ ] Replace flashcard mock data with API calls.
- [ ] Integrate resource endpoints.
- [ ] Validate loading and error handling.

---

# PHASE 9 — Study Mode and Leitner Backend

**Goal:** Implement persistent user-specific spaced repetition.

- [ ] Design user card progress table.
- [ ] Implement card progress retrieval.
- [ ] Implement Leitner progression service.
- [ ] Implement assessment submission for Study Mode.
- [ ] Calculate next review dates.
- [ ] Retrieve cards due for review.
- [ ] Persist progress independently per user.
- [ ] Integrate Study Mode frontend with backend.
- [ ] Verify that guest activity remains separate.
- [ ] Test progression and scheduling edge cases.

---

# PHASE 10 — Test Mode and Assessment Backend

**Goal:** Implement persistent assessments independent of Leitner scheduling.

### Test Sessions

- [ ] Design test session database model.
- [ ] Design individual test response model.
- [ ] Implement assessment creation endpoint.
- [ ] Retrieve all eligible cards from the selected set.
- [ ] Implement randomized question ordering.
- [ ] Persist assessment question ordering.
- [ ] Persist test configuration and timer duration.
- [ ] Implement individual response submission.
- [ ] Implement assessment completion endpoint.
- [ ] Handle unanswered questions.
- [ ] Prevent duplicate submissions.
- [ ] Preserve historical question and answer snapshots.

### Timer Validation

- [ ] Validate timer duration on the backend.
- [ ] Store assessment start and completion timestamps.
- [ ] Establish server-side expiration rules.
- [ ] Prevent clients from submitting expired assessments as completed.
- [ ] Handle interrupted sessions.

### Results

- [ ] Calculate assessment averages.
- [ ] Calculate grade distributions.
- [ ] Retrieve historical test results.
- [ ] Retrieve individual assessment responses.
- [ ] Implement assessment retake functionality.

### Integration

- [ ] Replace frontend mock assessments with API responses.
- [ ] Integrate test session creation.
- [ ] Integrate response submission.
- [ ] Integrate completion and result retrieval.
- [ ] Verify historical assessments remain unchanged.

---

# PHASE 11 — User Dashboard and Analytics Backend

**Goal:** Replace mock dashboard metrics with real aggregated database queries.

### User Analytics

- [ ] Calculate overall assessment averages.
- [ ] Calculate average scores by subject.
- [ ] Calculate average scores by flashcard set.
- [ ] Identify strongest and weakest subjects.
- [ ] Identify consistently low-scoring flashcards.
- [ ] Calculate grade distributions.
- [ ] Retrieve historical assessment activity.
- [ ] Calculate performance trends over time.
- [ ] Retrieve upcoming Leitner reviews.

### Integration

- [ ] Implement dashboard API endpoints.
- [ ] Connect frontend dashboard to real data.
- [ ] Implement loading and error states.
- [ ] Validate aggregate calculations against known test data.
- [ ] Optimize SQL aggregation queries.

---

# PHASE 12 — Administrator Analytics and User Management Backend

**Goal:** Implement persistent administrator operations and platform-wide analytics.

### User Management

- [ ] Retrieve registered users.
- [ ] Implement user search and filtering.
- [ ] Retrieve individual user profiles.
- [ ] Retrieve user assessment history.
- [ ] Retrieve user progress statistics.
- [ ] Implement account status management.
- [ ] Implement role management with safeguards.

### Platform Analytics

- [ ] Calculate total registered users.
- [ ] Calculate active user statistics.
- [ ] Calculate total completed assessments.
- [ ] Calculate platform-wide average scores.
- [ ] Identify popular subjects and sets.
- [ ] Identify frequently missed questions.
- [ ] Compare performance across subjects.
- [ ] Track aggregate performance trends.

### Integration

- [ ] Connect administrator user management interface.
- [ ] Connect platform analytics dashboard.
- [ ] Validate administrator authorization.
- [ ] Validate data aggregation.

---

# PHASE 13 — Quality Assurance, Security, and Optimization

**Goal:** Prepare the complete application for production.

### Testing

- [ ] Write backend unit tests.
- [ ] Write SQL and database integration tests.
- [ ] Test authentication workflows.
- [ ] Test authorization boundaries.
- [ ] Test content management endpoints.
- [ ] Test assessment workflows.
- [ ] Test Leitner progression.
- [ ] Test dashboard calculations.
- [ ] Test administrator operations.
- [ ] Test complete frontend-to-backend workflows.

### Security

- [ ] Validate all incoming requests.
- [ ] Protect sensitive endpoints.
- [ ] Prevent unauthorized access to user data.
- [ ] Implement secure session handling.
- [ ] Configure rate limiting.
- [ ] Prevent SQL injection using parameterized queries.
- [ ] Protect against common web vulnerabilities.
- [ ] Secure production environment variables.

### Performance

- [ ] Review SQL execution plans.
- [ ] Add appropriate database indexes.
- [ ] Optimize expensive aggregation queries.
- [ ] Implement pagination.
- [ ] Optimize frontend rendering.
- [ ] Review network requests.
- [ ] Test timer behavior under realistic conditions.

---

# PHASE 14 — Deployment and Release

**Goal:** Deploy a functional production application.

- [ ] Configure production environment variables.
- [ ] Provision production PostgreSQL database.
- [ ] Configure production database migrations.
- [ ] Deploy Express API.
- [ ] Deploy React frontend.
- [ ] Configure production CORS.
- [ ] Configure HTTPS.
- [ ] Configure production logging.
- [ ] Create administrator account securely.
- [ ] Seed initial learning content.
- [ ] Test registration and authentication.
- [ ] Test guest study functionality.
- [ ] Test authenticated Study Mode.
- [ ] Test timed Test Mode.
- [ ] Test dashboard analytics.
- [ ] Test administrator management.
- [ ] Update README with deployment instructions.

---

# POST-MVP — Future Enhancements

These features should be considered after the initial release.

- [ ] Personalized study recommendations.
- [ ] Daily study goals and streaks.
- [ ] Timed assessments with multiple timer presets.
- [ ] Custom user-created flashcard sets.
- [ ] Bookmarked questions.
- [ ] Timed mock interview simulations.
- [ ] Additional assessment types.
- [ ] Exportable performance reports.
- [ ] More advanced spaced-repetition algorithms.
- [ ] Search across all technical concepts.
- [ ] Additional administrator analytics.
- [ ] Question tagging by difficulty and interview category.

---

# MVP Release Criteria

The first production release is considered complete when:

1. Guests can explore the application and study published flashcards.
2. Guests can access curated learning resources and job boards.
3. Users can register and authenticate securely.
4. Authenticated users can access a personalized dashboard.
5. Users can review all questions and answers in Study Mode.
6. Study Mode supports persistent Leitner progression.
7. Users can select a flashcard set and start a shuffled assessment.
8. Test Mode presents one question at a time.
9. Test Mode supports a configurable per-question timer with a 30-second default.
10. Users can self-assess each question using the four-point grading scale.
11. Test results and individual responses are saved.
12. Test Mode does not modify Leitner progress.
13. Dashboard statistics reflect saved assessment history.
14. Administrators can manage subjects, sets, flashcards, and users.
15. Administrators can access aggregated platform analytics.
16. The application is tested, deployed, and documented.
