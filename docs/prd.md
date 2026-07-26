# Nashik One - Product Requirement Document (PRD)

## Vision
To establish Nashik as a premier smart city by creating a centralized, accessible, and highly efficient digital platform for all civic interactions, empowering citizens and streamlining administrative workflows.

## Mission
To build a unified digital portal ("Nashik One") that seamlessly connects citizens with municipal departments, providing an intuitive interface for issue reporting, tracking, and resolution, powered by AI and robust backend architecture.

## Problem Statement
Currently, citizens face fragmented, opaque, and inefficient processes when reporting civic issues. Municipal departments struggle with decentralized data, manual triage, and lack of real-time insights, leading to prolonged resolution times and citizen dissatisfaction.

## Goals
1. Centralize all civic complaint management into a single, unified platform.
2. Automate triage and department assignment using AI (Gemini).
3. Provide real-time transparency and tracking for citizens.
4. Deliver a robust, role-based dashboard for municipal staff.

## Success Metrics
- 30% reduction in average complaint resolution time.
- 90% accuracy in AI-driven department assignment.
- 50% increase in active citizen engagement on the platform within 6 months.
- 99.9% system uptime.

## User Personas
1. **The Active Citizen (Ravi)**: Wants a quick, mobile-friendly way to report issues like potholes and track their status.
2. **The Department Operator (Priya)**: Needs a streamlined dashboard to view assigned complaints, update statuses, and communicate internally.
3. **The Super Admin (Mr. Sharma)**: Requires high-level analytics, system configuration tools, and the ability to manage operators.

## User Stories
- As a citizen, I want to upload multiple photos of an issue so the department understands the severity.
- As a citizen, I want to see a timeline of updates on my complaint so I know it's being handled.
- As an operator, I want AI to pre-categorize complaints so I save time on triage.
- As an admin, I want to view a dashboard with resolution metrics across all departments.

## Functional Requirements
- **Authentication**: JWT-based email/password registration, login, and secure sessions.
- **Complaint Management**: Full CRUD capabilities, multi-image upload (Cloudinary), location capture (Google Maps), timeline tracking.
- **AI Integration**: Automated categorization, severity detection, and department routing via Gemini API.
- **Dashboards**: Role-specific views (Citizen, Staff, Admin) with relevant metrics and charts.
- **Notifications**: System alerts for status changes and important updates.

## Non-Functional Requirements
- **Performance**: Frontend must load in under 2 seconds; API responses under 500ms.
- **Architecture**: Decoupled Vanilla JS frontend and Express.js backend.
- **Accessibility**: UI must meet WCAG 2.1 AA standards.
- **Responsiveness**: Mobile-first design adapting seamlessly to all screen sizes.

## Modules
- Authentication & Authorization
- Citizen Complaint Portal
- Department Operator Workspace
- Admin Analytics Dashboard
- AI Processing Engine
- Notification System

## Feature List
- User Registration/Login
- Interactive Dashboard (Chart.js)
- Complaint Submission Form with Maps & Images
- Dynamic Complaint Timeline
- Automated AI Triage
- Profile Management
- Internal Staff Notes
- System Notifications

## Future Scope
- Mobile Native Applications (iOS/Android).
- Integration with smart city IoT sensors.
- Multilingual support (Marathi, Hindi, English).
- Citizen sentiment analysis.

## Risks
- Adoption friction among less tech-savvy demographics.
- AI categorization inaccuracies requiring manual overrides.
- Third-party API rate limits (Gemini, Maps).

## Constraints
- **Strict Frontend Tech Stack**: Pure HTML5, CSS3, Vanilla JS. NO React or frontend frameworks allowed.
- Backend must be Node.js/Express.js (Next.js is deprecated).

## MVP Scope
- Secure Auth.
- Basic complaint submission and tracking.
- Simple dashboard for citizens and staff.
- Foundational AI triage.

## Version History
- **v0.1.0** - Initial PRD created.
