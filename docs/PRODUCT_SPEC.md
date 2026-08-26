# 5pctclub — Full Product Build Specification

> This is the master product specification as given, preserved verbatim
> (product name normalized to **5pctclub** throughout). It is the source
> of truth for scope and intent. `docs/ARCHITECTURE.md` records the
> concrete technology decisions made to implement it, and
> `docs/ROADMAP.md` tracks phase-by-phase progress against it. See
> `docs/CONTENT_GUIDELINES.md` for the content pedagogy rule that governs
> every lesson, challenge, project, and debugging scenario — it was given
> alongside this spec and is just as load-bearing.

## 1. ROLE

You are a senior product architect, UX designer, UI engineer, backend engineer, database engineer, AI engineer, DevOps engineer, QA engineer, and security engineer.

Your job is to design and build a production-ready learning platform for software engineers.

The platform teaches:

* System Design
* Distributed Systems
* Backend Engineering
* AI-based Product Development
* AI Agents
* LLM Application Development
* Software Architecture
* Database Engineering
* API Design
* Cloud & Infrastructure
* Production Debugging
* Problem Solving
* Coding/DSA
* Technical Interview Preparation

The product should NOT feel like a traditional course platform.

The experience should feel like:

Medium + Linear + modern developer tooling + interactive learning platform + AI mentor.

The product should be premium, clean, extremely readable, technically sophisticated, and highly usable.

## 2. CORE PRODUCT PHILOSOPHY

The platform should follow:

Learn → Understand → Practice → Build → Break → Debug → Evaluate → Improve

Do NOT simply provide videos and articles.

Every major topic should eventually lead to practical application.

Example:

User learns:

Load Balancing

Then:

1. Reads the concept.
2. Listens to an AI explanation.
3. Answers questions.
4. Solves an architecture problem.
5. Designs a load-balanced system.
6. Gets AI evaluation.
7. Implements a small project.
8. Tests it under load.
9. Debugs failures.
10. Gets a final score.

The platform should make the learner feel that they are becoming a real software engineer.

## 3. PLATFORM TARGETS

Build the architecture so the product supports:

**Web** — Primary learning and development experience.

**Android** — Mobile learning, practice, AI tutor and Listen Mode.

**iOS** — Mobile learning, practice, AI tutor and Listen Mode.

The initial implementation may prioritize Web, but the backend and APIs must be designed for all three clients.

Use a responsive design system from day one.

## 4. UI / UX DIRECTION

IMPORTANT

The UI must feel inspired by the reading experience of Medium.

Do NOT copy Medium's exact design.

Use the principles:

* typography-first
* extremely readable
* generous whitespace
* clean layouts
* minimal visual noise
* excellent article typography
* clear hierarchy
* subtle borders
* subtle shadows
* restrained colors
* professional appearance
* excellent dark mode
* responsive layout

The application should feel like a premium technical publication combined with an engineering workspace.

Avoid:

* excessive gradients
* excessive cards
* excessive rounded containers
* childish gamification
* flashy dashboards
* unnecessary animations
* cluttered sidebars
* excessive colors

## 5. DESIGN SYSTEM

Create a complete reusable design system.

Define:

* typography
* font families
* heading hierarchy
* body text
* code typography
* spacing
* border radius
* shadows
* buttons
* inputs
* dropdowns
* tabs
* navigation
* cards
* alerts
* modals
* tooltips
* badges
* progress indicators
* code blocks
* diagrams
* breadcrumbs
* tables
* article components

Every page must use the same design system.

Do NOT create one-off styles for individual pages unless absolutely necessary.

## 6. APPLICATION STRUCTURE

Create the following major areas:

```
/
├── Home
├── Explore
├── Learn
├── System Design
├── AI Engineering
├── Backend Engineering
├── Distributed Systems
├── Databases
├── Problem Solving
├── Projects
├── Practice
├── Interview
├── AI Mentor
├── Listen Mode
├── Progress
├── Profile
└── Settings
```

Authenticated users should have a personalized dashboard.

## 7. LANDING PAGE

Create a premium landing page.

Hero:

Learn to Build Real Software.

Supporting statement:

Master system design, backend engineering, AI development and production engineering through interactive learning and AI-powered practice.

Primary CTA: Start Learning

Secondary CTA: Explore Curriculum

Include:

* platform overview
* system design preview
* AI mentor preview
* project-building preview
* Listen Mode preview
* problem solving preview
* testimonials placeholder
* pricing
* FAQ
* footer

The landing page should communicate that this is NOT another video course platform.

## 8. AUTHENTICATION

Implement complete authentication.

Features:

* Create account
* Login
* Logout
* Email verification
* Forgot password
* Reset password
* Change password
* Session management
* Refresh tokens
* Secure cookies/token handling
* OAuth architecture
* Google login support
* Apple login support
* Account deletion
* Profile management

User onboarding should ask:

* experience level
* programming languages
* current role
* target role
* interests
* learning goals
* daily available time

Use this information to personalize the learning experience.

## 9. USER PROFILE

Profile should include:

* name
* profile picture
* bio
* experience
* skills
* learning goals
* completed courses
* completed challenges
* projects
* system design score
* problem-solving score
* AI engineering score
* learning streak
* achievements

Make the profile feel professional, not like a gaming profile.

## 10. DASHBOARD

Dashboard should answer: **What should I learn today?**

Show:

**Continue Learning** — Resume the last lesson.

**Today's Goal** — Example: Complete 30 minutes of System Design.

**Recommended** — AI-generated recommendations based on weak areas.

**Progress** — Show skill progression.

**Current Learning Path** — Example:

```
Computer Networking
      ↓
HTTP
      ↓
Load Balancing
      ↓
Caching
      ↓
Databases
      ↓
Distributed Systems
      ↓
System Design
```

**Daily Challenge** — One problem per day.

**AI Mentor** — Show a short personalized recommendation.

## 11. CONTENT MANAGEMENT ARCHITECTURE

The platform must support structured educational content.

Content hierarchy:

```
Course
 └── Module
      └── Chapter
           └── Lesson
                ├── Article
                ├── Video
                ├── Audio
                ├── Quiz
                ├── Challenge
                ├── Code Exercise
                └── System Design Exercise
```

Every lesson should have:

* title
* slug
* summary
* difficulty
* estimated duration
* prerequisites
* content
* examples
* diagrams
* code
* exercises
* quiz
* related lessons

Track user completion.

## 12. SYSTEM DESIGN CURRICULUM

This is one of the most important parts of the platform.

Build System Design from absolute beginner level to advanced architecture.

**LEVEL 1 — FUNDAMENTALS**: What is system design? Functional requirements, non-functional requirements, scalability, availability, reliability, latency, throughput, capacity planning, bottlenecks, trade-offs.

**LEVEL 2 — COMPUTER NETWORKING**: Internet fundamentals, IP, TCP, UDP, HTTP, HTTPS, TLS, DNS, TCP handshake, HTTP lifecycle, WebSockets, network latency, bandwidth. Interactive visualizations should be used where useful.

**LEVEL 3 — API DESIGN**: REST, GraphQL, gRPC, API versioning, pagination, filtering, authentication, authorization, rate limiting, idempotency, error handling, API gateways. Include practical API design exercises.

**LEVEL 4 — LOAD BALANCING**: Why load balancers exist, L4 vs L7, round robin, least connections, consistent hashing, health checks, failover, reverse proxies. Include architecture diagrams.

**LEVEL 5 — CACHING**: Cache fundamentals, Redis, cache-aside, write-through, write-back, TTL, cache invalidation, cache stampede, hot keys, distributed cache. Include practical challenges.

**LEVEL 6 — DATABASES**: SQL (PostgreSQL, MySQL, schema design, normalization, indexes, query optimization, transactions, isolation levels). NoSQL (MongoDB, DynamoDB, Cassandra, key-value stores, document stores, wide-column stores). SQL vs NoSQL, replication, read replicas, leader/follower, partitioning, sharding, consistency.

**LEVEL 7 — DISTRIBUTED SYSTEMS**: CAP theorem, consistency models, eventual consistency, strong consistency, distributed transactions, consensus, leader election, replication, partitioning, failure handling, retries, exponential backoff, circuit breakers, bulkheads, idempotency.

**LEVEL 8 — MESSAGE QUEUES**: Queues, Kafka, RabbitMQ, producers, consumers, partitions, offsets, consumer groups, ordering, delivery semantics, at-most-once, at-least-once, exactly-once concepts, dead letter queues.

**LEVEL 9 — MICROSERVICES**: Service boundaries, service discovery, API gateway, synchronous communication, asynchronous communication, distributed tracing, service failure, data ownership, event-driven architecture.

**LEVEL 10 — OBSERVABILITY**: Logs, metrics, traces, Prometheus, Grafana, OpenTelemetry, alerts, SLO, SLA, SLI, error budgets.

**LEVEL 11 — CLOUD & INFRASTRUCTURE**: Docker, Kubernetes, containers, deployments, autoscaling, horizontal scaling, vertical scaling, cloud architecture, CDN, object storage, infrastructure fundamentals.

**LEVEL 12 — ADVANCED SYSTEM DESIGN**: Distributed locks, rate limiter architecture, notification systems, search systems, recommendation systems, payment systems, job scheduling, real-time systems, streaming systems, multi-region architecture, disaster recovery, data pipelines.

## 13. SYSTEM DESIGN PRACTICE

Create an interactive System Design interview environment.

Example: Design YouTube.

The user receives requirements (Users: 500M, DAU: 100M, Uploads/day: 10M).

User must determine: functional requirements, non-functional requirements, APIs, storage, databases, caching, queues, services, scaling, failure handling.

The user should be able to create an architecture visually, with components, connectors, labels, databases, queues, caches, services, load balancers.

AI evaluates the architecture.

## 14. AI SYSTEM DESIGN EVALUATOR

AI should evaluate: requirements, scalability, availability, consistency, database choice, caching, communication, bottlenecks, failure scenarios, security, cost, observability.

Generate a score breakdown, e.g.:

```
Overall Score: 78/100
Scalability: 82
Availability: 75
Database Design: 90
Caching: 70
Failure Handling: 55
Security: 81
```

Then explain weaknesses.

The AI should NOT simply reveal the correct answer. It should teach through hints.

## 15. AI PRODUCT DEVELOPMENT

Create a separate major learning track.

Teach: LLM fundamentals, tokens, embeddings, vector databases, RAG, prompt engineering, structured outputs, function calling, tool use, AI agents, agent workflows, memory, evaluation, hallucination handling, AI security, AI observability, AI cost optimization, production AI architecture.

## 16. AI PROJECT BUILDER

Users should be able to choose to build a project (e.g. "Build an AI customer-support platform").

The system generates: requirements, architecture, milestones, database schema, APIs, implementation plan, testing strategy, deployment plan.

AI acts as a mentor. Do NOT simply generate everything immediately. Force the learner to make engineering decisions.

## 17. AI CODING AGENT

Create an AI workspace where users can interact with an engineering agent.

Capabilities: explain code, generate code, refactor code, write tests, debug, review architecture, review database schema, review APIs, explain errors, generate documentation.

The agent should have project context.

## 18. PROBLEM SOLVING

Create a LeetCode-inspired problem-solving area.

Categories: DSA, backend, databases, APIs, distributed systems, debugging, architecture, production incidents.

Every problem should support: problem statement, constraints, hints, solution, test cases, difficulty, explanation, AI mentor.

Do NOT make every problem purely algorithmic. The platform's differentiator is engineering problem solving.

## 19. PRODUCTION INCIDENT SIMULATOR

Create realistic production scenarios, e.g.:

```
Requests: 500K/min
P99 latency: 4.2 seconds
Database CPU: 94%
Redis: healthy
Kafka lag: 2.3M
```

Ask: What is happening?

The user investigates. Provide logs, metrics and traces. The user identifies the root cause. AI evaluates the reasoning.

## 20. LISTEN MODE

Build a first-class Listen Mode.

Users can listen to: lessons, system design explanations, AI conversations, interview preparation, daily engineering briefings.

AI should explain concepts naturally. After explanation, AI can ask questions (e.g. "Why would you use a cache here?"). The user can answer using voice. AI evaluates the response.

Mobile should prioritize this feature.

## 21. AI INTERVIEWER

Create: Coding Interview, System Design Interview, Backend Interview, AI Engineering Interview, Behavioral Interview.

AI should: ask questions, listen to answers, challenge assumptions, ask follow-up questions, score answers, identify weak areas, provide feedback.

Do not make interviews scripted. Use dynamic follow-up questions.

## 22. LEARNING PATHS

Create predefined paths (Backend Engineer, AI Engineer, Senior Software Engineer — each a step sequence through the relevant tracks). AI should also create personalized paths.

## 23. PROGRESS SYSTEM

Track: lessons completed, problems solved, projects completed, interview scores, system design scores, AI engineering score, daily streak, weak topics, strong topics, learning time.

Create a skill map, e.g.:

```
System Design       ████████░░ 82%
Databases           █████████░ 91%
Networking          ██████░░░░ 63%
Distributed Systems █████░░░░░ 54%
AI Engineering      ███████░░░ 72%
```

## 24. SEARCH

Implement global search across lessons, courses, challenges, projects, system designs, documentation. Fast. Support Cmd/Ctrl+K command palette.

## 25. DATABASE

Design a production-ready relational database. At minimum support entities such as: users, profiles, sessions, subscriptions, courses, modules, lessons, lesson_progress, skills, user_skills, challenges, challenge_attempts, projects, project_progress, system_design_problems, system_design_attempts, ai_sessions, ai_messages, interviews, interview_sessions, interview_scores, achievements, notifications.

Use proper primary keys, foreign keys, indexes, constraints, unique constraints, timestamps, soft deletion where appropriate. Do not rely only on application-level validation.

## 26. DATABASE VALIDATION

Implement validation at multiple levels:

**Frontend** — required fields, formats, password strength, email, input length.

**Backend** — validate every request. Never trust frontend validation.

**Database** — NOT NULL, UNIQUE, CHECK, FOREIGN KEY, appropriate constraints. Test invalid database operations.

## 27. API DESIGN

Use clean REST APIs initially:

```
/api/v1/auth
/api/v1/users
/api/v1/courses
/api/v1/lessons
/api/v1/progress
/api/v1/challenges
/api/v1/projects
/api/v1/system-design
/api/v1/interviews
/api/v1/ai
/api/v1/subscriptions
```

Implement: authentication, authorization, pagination, filtering, sorting, validation, rate limiting, consistent error responses, request IDs, logging. Document APIs.

## 28. SECURITY

Implement: password hashing, secure sessions, CSRF protection where applicable, XSS protection, SQL injection prevention, rate limiting, authorization, secure headers, input sanitization, secrets management, audit logging, account deletion, privacy controls.

AI systems must also protect against: prompt injection, data leakage, malicious tool calls, excessive API usage, runaway agent costs.

## 29. PAYMENTS

Create subscription architecture.

**Free** — Limited access.

**Pro** — ₹499/month. Includes: complete curriculum, AI mentor, Listen Mode, system design evaluator, projects, interviews, advanced challenges.

Design payment abstraction so providers can be changed. Support Indian payment providers initially. Do not hardcode payment provider logic throughout the application.

## 30. ADMIN PANEL

Build an admin dashboard. Admin should manage: users, courses, modules, lessons, challenges, projects, system design questions, subscriptions, AI usage, reports, content publishing, analytics.

Content workflow: Draft → Review → Published → Archived.

## 31. ANALYTICS

Track: signup conversion, lesson completion, DAU, MAU, retention, subscription conversion, churn, AI usage, Listen Mode usage, challenge completion, average learning time. Avoid collecting unnecessary personal information.

## 32. NOTIFICATIONS

Support: learning reminders, daily challenge, streak reminder, new content, subscription notifications, interview reminders. Users must control notification preferences.

## 33. RESPONSIVE DESIGN

Must work on desktop, laptop, tablet, mobile browser. Don't simply shrink desktop UI — create responsive layouts intentionally.

## 34. MOBILE DESIGN

Android/iOS should prioritize: Listen Mode, lessons, AI mentor, daily challenge, interview mode, progress, notifications. System-design diagram editing can be simplified on mobile.

## 35. ACCESSIBILITY

Implement: keyboard navigation, semantic HTML, screen-reader support, accessible forms, sufficient contrast, focus states, reduced motion, proper labels, accessible error messages. Target WCAG AA where practical.

## 36. PERFORMANCE

Target: fast initial load, optimized images, lazy loading, code splitting, caching, pagination, efficient database queries, background jobs for expensive operations. AI requests should not block the main application unnecessarily.

## 37. OBSERVABILITY

Implement: structured logs, request IDs, error tracking, metrics, API latency monitoring, database monitoring, AI latency, AI token usage, AI cost tracking. Create dashboards suitable for production.

## 38. TESTING

**Unit tests** for business logic. **Integration tests** for APIs and database. **End-to-end tests** for signup, login, lesson completion, challenge submission, subscription, AI session. **Security tests** for authentication, authorization, invalid inputs, rate limits. **Load tests** for critical APIs.

## 39. CI/CD

Pipeline: Lint → Type Check → Unit Tests → Integration Tests → Build → Security Scan → Docker Build → Deployment. Environment separation: development, staging, production. Never commit secrets.

## 40. ARCHITECTURE

Start with a modular monolith unless there is a strong reason to introduce microservices. Keep clear boundaries: Auth, Users, Learning, Content, Challenges, Projects, AI, Interviews, Payments, Notifications, Analytics. The architecture must allow future extraction into services. Do NOT introduce microservices merely because this is a system-design learning platform.

## 41. AI ARCHITECTURE

Create an AI abstraction layer. Do not couple the application directly to one model provider. Support OpenAI, Anthropic, Google, and future providers. Implement: model routing, token tracking, cost tracking, conversation history, context management, streaming responses, retry handling, fallback models, safety controls.

## 42. AI MEMORY

AI Mentor should understand the learner. Store relevant learning context: completed lessons, failed challenges, weak topics, projects, interview history, system design evaluations. AI should be able to say things like "You struggled with database consistency in your last two system designs. Let's practice that."

## 43. CONTENT EDITOR

Create a rich content editor for admins. Support: headings, paragraphs, code blocks, tables, images, diagrams, callouts, quizzes, questions, embeds. Technical articles must render beautifully. Code blocks should support syntax highlighting and copy buttons.

## 44. SYSTEM DESIGN DIAGRAM EDITOR

Create an interactive canvas. Components: Client, Mobile App, Web App, Load Balancer, API Gateway, Service, Database, Redis, Kafka, Queue, CDN, Object Storage, Search, External Service. Allow drag, drop, connect, label, delete, duplicate, zoom, pan. Save architecture versions. Allow AI to inspect the architecture.

## 45. AI DIAGRAM ANALYSIS

When the user submits a design, AI should analyze: requirements, architecture, data flow, scaling, reliability, security, cost, bottlenecks, failure modes. Provide feedback without immediately exposing the ideal architecture.

## 46. VERSION HISTORY

For projects and system designs, allow the learner to compare design versions. This creates a visible learning journey.

## 47. UI NAVIGATION

Desktop navigation should be simple: Logo, Learn, Practice, Build, Interview, Search, AI Mentor, Profile. Inside Learn: System Design, AI Engineering, Backend, Distributed Systems, Databases, Problem Solving. Avoid huge navigation menus.

## 48. ARTICLE EXPERIENCE

Technical articles should be extremely readable. Use narrow content width, large readable typography, clear headings, sticky table of contents on desktop, reading progress, code blocks, diagrams, inline references, related lessons. The article experience is one of the most important UX elements.

## 49. DARK MODE

Implement a premium dark mode. Do not simply invert colors — design dark mode intentionally. Code blocks, diagrams, cards and typography must remain readable.

## 50. GAMIFICATION

Keep it professional. Use streaks, skill levels, progress, milestones, achievements. Avoid cartoon graphics, excessive points, childish animations. The user should feel like they are progressing toward becoming a better engineer.

## 51. SEO

Public learning content should be SEO-friendly. Implement SSR/SSG where appropriate, metadata, OpenGraph, structured data, canonical URLs, sitemap, robots.txt, clean URLs (e.g. `/system-design/database-sharding`, `/ai/rag`).

## 52. PRODUCT QUALITY BAR

The application must feel like a product that could charge ₹499/month. Before considering a feature complete, ask: *would a professional software engineer pay for this?* If not, improve it. Avoid placeholder-quality UI, generic AI-generated dashboards, unnecessary cards, poor typography, inconsistent spacing.

## 53. IMPLEMENTATION RULES

Do not attempt to generate the entire product blindly in one step. Work in phases:

- **Phase 1**: design system, landing page, authentication, onboarding, database, API foundation, dashboard.
- **Phase 2**: content engine, article reader, curriculum, progress tracking, search.
- **Phase 3**: system design curriculum, challenges, diagram editor, AI evaluator.
- **Phase 4**: AI Mentor, AI Product Builder, AI coding workspace.
- **Phase 5**: Listen Mode, AI interviewer, voice interaction.
- **Phase 6**: payments, subscriptions, admin panel, analytics.
- **Phase 7**: mobile applications, push notifications, mobile Listen Mode.
- **Phase 8**: production hardening — security, performance, observability, load testing, CI/CD, backups, disaster recovery.

## 54. DEVELOPMENT WORKFLOW

Before coding: inspect the repository, understand existing architecture, identify available technologies, create architecture documentation, create database schema, create API contracts, create design system, create implementation roadmap. Then implement incrementally.

After each phase: run tests, run lint, run type checking, verify database migrations, verify APIs, verify UI, fix issues, update documentation. Do not leave broken features behind.

## 55. DATABASE MIGRATIONS

All schema changes must use migrations. Never manually modify production schemas. Every migration must be deterministic, be reversible where practical, have proper constraints, be tested, work on a clean database. Create seed data for development.

## 56. DEMO CONTENT

Create enough initial content to demonstrate the complete product. At minimum: System Design (Introduction, Scalability, Load Balancing, Caching, Database Indexing, Database Replication, Sharding, Kafka, CAP theorem, Distributed Systems), AI (LLM Fundamentals, Prompt Engineering, Embeddings, RAG, AI Agents, Tool Calling, AI Product Architecture), and challenges (10 System Design, 10 Backend, 10 AI Engineering, 10 Production debugging, 20 coding/DSA).

## 57. FINAL UX FLOW

Landing Page → Create Account → Onboarding → Choose Goal → Personalized Roadmap → Dashboard → Lesson → Interactive Explanation → Practice → AI Evaluation → Build Project → Production Challenge → Interview → Progress → Next Recommendation.

## 58. SUCCESS METRICS

Design the architecture to measure: Activation (first lesson completed), Engagement (lessons/week), Learning (challenge completion), Retention (7-day / 30-day), Monetization (Free → Pro conversion), Product value (challenges solved, system designs completed, projects built, AI sessions, interview sessions).

## 59. MOST IMPORTANT PRODUCT PRINCIPLE

Do not build a content repository. Build an **AI ENGINEERING LEARNING ENVIRONMENT**. The user should feel "this platform is helping me become a better engineer every day" — not "I'm watching another programming course." Every feature should reinforce that principle.

## 60. FINAL DELIVERABLE

Complete product architecture; UI/UX design system; responsive web application; authentication; user management; database schema; database migrations; API layer; learning platform; System Design curriculum; System Design simulator; interactive architecture editor; AI evaluator; AI Mentor; AI Product Builder; problem-solving platform; production incident simulator; AI Interviewer; Listen Mode; progress system; subscription system; admin CMS; analytics; notifications; SEO; accessibility; automated tests; CI/CD; security controls; production documentation.

The final result must be production-oriented, modular, scalable, secure, responsive and visually polished. Do not stop at creating mockups — implement the actual working product functionality wherever possible. If a feature requires an external API or paid service, create a clean abstraction and a working development implementation with environment variables and clear setup instructions.

At every stage prioritize: **UX → correctness → maintainability → security → performance → scalability.**
