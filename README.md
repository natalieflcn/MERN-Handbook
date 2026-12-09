# MERN Handbook

A SWE full-stack interview preparation platform designed to help aspiring software engineers, like myself, strengthen their technical knowledge through structured learning, active recall, spaced repetition, and performance tracking.

## Overview

SWE Handbook is an interactive learning platform built to help developers prepare for SWE full-stack software engineering interviews.

The application organizes technical concepts into hierarchical flashcard collections, allowing users to study individual topics, test their understanding, and track their progress over time.

Unlike traditional flashcard applications, SWE Handbook combines the Leitner spaced-repetition system with self-assessed performance tracking to help users identify knowledge gaps and prioritize areas that require additional attention.

The platform offers three experiences:

- **Guest:** Explore the platform, practice publicly available flashcard sets, and discover external learning resources and job opportunities.
- **Authenticated User:** Review flashcard sets, take recorded assessments, track performance, and review historical results.
- **Administrator:** Manage learning content, oversee users, and analyze platform-wide learning statistics.

## Core Features

### 1. Guest Experience

Visitors can explore the platform without creating an account.

- **Home:** Introduction to the platform, its purpose, and how it works.
- **Study:** Access publicly available flashcard sets and practice using the Leitner system.
- **Resources:** Browse curated educational resources, documentation, tutorials, and software engineering job boards.

Guest progress is not recorded outside of the session and does not contribute to authenticated user analytics.

### 2. Authenticated User Experience

Registered users receive access to personalized learning tools and performance analytics.

#### Dashboard

A centralized overview of learning progress and performance.

Planned metrics include:

- Average self-assessment score across completed tests.
- Average score by subject and flashcard set.
- Strongest and weakest technical concepts.
- Questions with consistently low assessment scores.
- Historical performance and improvement trends.
- Total questions reviewed and mastered.
- Calendar displaying Testing streak.
- Recommended flashcard sets to review.
- Test history and recent activity.

#### Study Mode

An unrestricted learning experience for reviewing technical concepts.

- Navigate through flashcards and review concepts without taking an assessment.
- Engage in a study session to practice flashcards sets using the Leitner system (initialized based on existing test scores, if available).

Study Mode does not influence assessment scores or performance statistics.

#### Test Mode

An assessment experience designed to evaluate knowledge retention.

- Select a subject and flashcard set.
- Generate a shuffled selection of questions, each flashcard only appearing once during the session (in contrast to Study Mode).
- Reveal answers after attempting to recall the concept or after timer expires (~30s or self-selected).
- Self-assess each response using our four-point grading scale.
- Save completed test sessions and individual question responses.
- Update progress based on self-assessment results.

**Self-assessment scale:**

| Score | Assessment                          | Description                                                                   |
| ----- | ----------------------------------- | ----------------------------------------------------------------------------- |
| 1     | Don't understand                    | I cannot explain the concept.                                                 |
| 2     | Understand, not memorized           | I understand it but cannot recall it reliably.                                |
| 3     | Memorized, needs better terminology | I understand and remember it but lack proper technical jargon.                |
| 4     | Mastered                            | I can accurately explain the concept using appropriate technical terminology. |

Every completed test contributes to the user's historical performance data.

### 3. Administrator Experience

The administrator has access to content management and platform analytics.

#### Content Management

Organize technical knowledge into a hierarchical structure:

- **Subjects:** Broad languages, technologies, and technical disciplines.
- **Flashcard Sets:** Individual topics belonging to a subject.
- **Flashcards:** Individual question-and-answer pairs belonging to a set.

Example:

JavaScript → Closures → Individual questions and answers.

Administrators can:

- Create, edit, publish, unpublish, and organize subjects.
- Create and manage flashcard sets.
- Create, edit, and delete flashcards.
- Control which content is publicly accessible.
- Maintain and update learning materials.

#### User Management

- View registered users.
- View individual user activity and progress.
- Monitor assessment history.
- Manage user account status and roles.

#### Platform Analytics

View aggregated information about how users interact with the application.

Potential metrics include:

- Total registered users.
- Active users.
- Most popular subjects and flashcard sets.
- Average assessment scores across users.
- Most frequently missed questions.
- Subjects with the lowest average scores.
- User improvement trends over time.

Administrator access and permissions must be enforced on the backend.

## Spaced Repetition: Leitner System

SWE Handbook uses an adapted Leitner system in Study Mode to prioritize flashcards based on a user's self-assessed understanding.

Each grade places the card in a review box. Lower boxes mean weaker understanding, so those cards come back sooner:

- **1 → Box 1:** comes back soonest (drawn 3 times as often as a Box 3 card).
- **2 → Box 2:** comes back sooner than Box 3 (drawn twice as often as a Box 3 card).
- **3 → Box 3:** comes back last.
- **4:** Card is mastered and does not appear again this session.

After every answer, the next card is drawn at random from the remaining cards, weighted by box (Box 1 ×3, Box 2 ×2, Box 3 ×1). The card you just answered is skipped unless it is the only card left. Each card can be answered at most 3 times per session, and the session ends when every card is mastered or has reached that limit.

If authenticated, the system will determine which cards are due for review based on their recent test grade (with grade 4 moved down to Box 3).

Otherwise, the system will default to organizing all flashcards into Box 1.

## Technology Stack

### Frontend

- React
- TypeScript
- React Router
- CSS / Tailwind CSS (to be determined)

### Backend

- Node.js
- Express
- TypeScript
- REST API

### Database

- PostgreSQL
- SQL

### Testing

- Vitest
- React Testing Library

### Development Tools

- Git and GitHub
- Claude Code
- Postman

## Data Architecture

The application will use a relational PostgreSQL database.

Primary entities:

| Entity           | Responsibility                            |
| ---------------- | ----------------------------------------- |
| User             | Authentication, profile, and role         |
| Subject          | Broad technical category                  |
| FlashcardSet     | Collection of related questions           |
| Flashcard        | Individual question and answer            |
| TestSession      | A user's assessment attempt               |
| TestResponse     | Individual response and self-assessment   |
| UserCardProgress | Individual average recorded progress      |
| Resource         | Curated learning resources and job boards |

Relationships will be designed to support independent user progress, historical assessments, and aggregated analytics.

## Application Architecture

The application will follow a client-server architecture.

- React handles the user interface, routing, and client-side interactions.
- Express exposes RESTful endpoints and handles application business logic.
- PostgreSQL stores users, learning content, test history, and progress.
- SQL manages database access and schema definitions.

The backend will be responsible for authentication, authorization, validation, test submission, Leitner progression, and analytics calculations.

## Project Goals

This project is intended to demonstrate practical full-stack development skills, including:

- TypeScript across frontend and backend applications.
- REST API design and implementation.
- Relational database modeling and SQL.
- Authentication and role-based authorization.
- State management and data fetching.
- Complex application workflows.
- Data aggregation and analytics.
- Automated testing.
- Application security and deployment.

## Future Improvements

Potential features for future releases:

- Custom study sessions based on weak concepts.
- Daily study goals and streak tracking.
- Search and filtering across technical subjects.
- Flashcard bookmarking.
- User-created private flashcard sets.
- Additional assessment types.
- Exportable learning statistics.
