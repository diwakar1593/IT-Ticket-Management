
# Enterprise IT Ticket Management System

## Project Overview
Enterprise IT Service Management application
for managing IT support tickets.

## Technology Stack

### Backend
- Java 25
- Spring Boot 4.1.1
- Maven
- Spring Data JPA
- Spring Security
- PostgreSQL 17
- Flyway

### Frontend
- React
- TypeScript
- Vite
- Axios

### Infrastructure
- Docker
- Docker Compose
- Microsoft Azure

## Architecture
Layered Modular Monolith.

## Development Phases
1. Architecture and Foundation
2. Authentication and User Management
3. Ticket Management
4. Assignment and Workflow
5. Comments and Attachments
6. SLA Management
7. Notifications
8. Dashboard and Analytics
9. Audit and Advanced Features
10. Testing and Deployment

## Development Rules
- Develop one phase at a time.
- Use Flyway for database migrations.
- Never expose JPA entities through APIs.
- Write unit and integration tests.
- Never commit secrets.
- Verify each phase before proceeding.
