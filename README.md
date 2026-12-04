# MERN Handbook

A MERN full-stack interview preparation platform designed to help aspiring software engineers, like myself, strengthen their technical knowledge through structured learning, active recall, spaced repetition, and performance tracking.

## Overview

MERN Handbook is an interactive learning platform built to help developers prepare for MERN full-stack software engineering interviews.

The application organizes technical concepts into hierarchical flashcard collections, allowing users to study individual topics, test their understanding, and track their progress over time.

Unlike traditional flashcard applications, MERN Handbook combines the Leitner spaced-repetition system with self-assessed performance tracking to help users identify knowledge gaps and prioritize areas that require additional attention.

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

Guest progress is not recorded and does not contribute to authenticated user analytics.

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

- Browse questions and answers within each flashcard set at your own pace.
- Navigate through cards without taking an assessment.
- Access the complete question bank for available subjects.
- Practice flashcards sets using the Leitner system.

Study Mode does not affect assessment scores or performance statistics.

#### Test Mode

An assessment experience designed to evaluate knowledge retention.

- Select a subject and flashcard set.
- Generate a shuffled selection of questions.
- Reveal answers after attempting to recall the concept on a set timer (~30s or self-selected).
- Self-assess each response using a four-point grading scale.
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

- Create, edit, publish, archive, and organize subjects.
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

MERN Handbook uses an adapted Leitner system to prioritize flashcards based on a user's self-assessed understanding.

Cards are assigned to different review boxes. Higher boxes represent stronger retention and longer review intervals.

The initial grading behavior will be:

- **1:** Reset to Box 1.
- **2:** Move down one box.
- **3:** Move up one box.
- **4:** Move up one box and use the longer review interval.

Each authenticated user maintains independent progress for each flashcard.

If authenticated, the system will determine which cards are due for review based on their current box and last review date.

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
| UserCardProgress | Individual recorded progress              |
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
- Timed mock assessments.
- User-created private flashcard sets.
- Additional assessment types.
- Exportable learning statistics.
