
-- ============================================================
-- V1: Initial IT Ticket Management database schema
-- Database: PostgreSQL 17
-- Primary keys: UUID
-- ============================================================

-- 1. Departments
CREATE TABLE departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(500),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Application users
CREATE TABLE app_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_id VARCHAR(50) UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(320) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(30) NOT NULL,
    department_id UUID,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_users_department
        FOREIGN KEY (department_id)
        REFERENCES departments(id),

    CONSTRAINT chk_user_role
        CHECK (role IN (
            'EMPLOYEE',
            'SUPPORT_ENGINEER',
            'ADMIN',
            'MANAGER'
        ))
);

CREATE UNIQUE INDEX uk_app_users_email_lower
    ON app_users (LOWER(email));

-- 3. Ticket categories
CREATE TABLE ticket_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(500),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. Ticket statuses
CREATE TABLE ticket_statuses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(60) NOT NULL,
    display_order INTEGER NOT NULL,
    is_terminal BOOLEAN NOT NULL DEFAULT FALSE
);

-- 5. Ticket priorities
CREATE TABLE ticket_priorities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(60) NOT NULL,
    display_order INTEGER NOT NULL
);

-- 6. Tickets
CREATE TABLE tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_number BIGINT GENERATED ALWAYS AS IDENTITY UNIQUE,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,

    requester_id UUID NOT NULL,
    assigned_to UUID,
    category_id UUID NOT NULL,
    status_id UUID NOT NULL,
    priority_id UUID NOT NULL,

    due_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    closed_at TIMESTAMPTZ,

    version BIGINT NOT NULL DEFAULT 0,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_ticket_requester
        FOREIGN KEY (requester_id) REFERENCES app_users(id),

    CONSTRAINT fk_ticket_assignee
        FOREIGN KEY (assigned_to) REFERENCES app_users(id),

    CONSTRAINT fk_ticket_category
        FOREIGN KEY (category_id) REFERENCES ticket_categories(id),

    CONSTRAINT fk_ticket_status
        FOREIGN KEY (status_id) REFERENCES ticket_statuses(id),

    CONSTRAINT fk_ticket_priority
        FOREIGN KEY (priority_id) REFERENCES ticket_priorities(id)
);

-- 7. Ticket comments
CREATE TABLE ticket_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id UUID NOT NULL,
    author_id UUID NOT NULL,
    comment_text TEXT NOT NULL,
    is_internal BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_comment_ticket
        FOREIGN KEY (ticket_id)
        REFERENCES tickets(id) ON DELETE CASCADE,

    CONSTRAINT fk_comment_author
        FOREIGN KEY (author_id)
        REFERENCES app_users(id)
);

-- 8. Ticket change history
CREATE TABLE ticket_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id UUID NOT NULL,
    changed_by UUID,
    field_name VARCHAR(100) NOT NULL,
    old_value TEXT,
    new_value TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_history_ticket
        FOREIGN KEY (ticket_id)
        REFERENCES tickets(id) ON DELETE CASCADE,

    CONSTRAINT fk_history_user
        FOREIGN KEY (changed_by)
        REFERENCES app_users(id)
);

-- 9. Ticket assignment history
CREATE TABLE ticket_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id UUID NOT NULL,
    assigned_to UUID NOT NULL,
    assigned_by UUID,
    assigned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    unassigned_at TIMESTAMPTZ,
    note VARCHAR(500),

    CONSTRAINT fk_assignment_ticket
        FOREIGN KEY (ticket_id)
        REFERENCES tickets(id) ON DELETE CASCADE,

    CONSTRAINT fk_assignment_assignee
        FOREIGN KEY (assigned_to)
        REFERENCES app_users(id),

    CONSTRAINT fk_assignment_assigner
        FOREIGN KEY (assigned_by)
        REFERENCES app_users(id)
);

-- 10. Performance indexes
CREATE INDEX idx_users_department
    ON app_users(department_id);

CREATE INDEX idx_tickets_requester
    ON tickets(requester_id);

CREATE INDEX idx_tickets_assigned_to
    ON tickets(assigned_to);

CREATE INDEX idx_tickets_status
    ON tickets(status_id);

CREATE INDEX idx_tickets_priority
    ON tickets(priority_id);

CREATE INDEX idx_tickets_category
    ON tickets(category_id);

CREATE INDEX idx_tickets_created_at
    ON tickets(created_at);

CREATE INDEX idx_comments_ticket
    ON ticket_comments(ticket_id);

CREATE INDEX idx_history_ticket
    ON ticket_history(ticket_id);

CREATE INDEX idx_assignments_ticket
    ON ticket_assignments(ticket_id);

-- 11. Initial ticket statuses
INSERT INTO ticket_statuses (code, name, display_order, is_terminal)
VALUES
    ('NEW',         'New',         1, FALSE),
    ('OPEN',        'Open',        2, FALSE),
    ('IN_PROGRESS', 'In Progress', 3, FALSE),
    ('PENDING',     'Pending',     4, FALSE),
    ('RESOLVED',    'Resolved',    5, TRUE),
    ('CLOSED',      'Closed',      6, TRUE),
    ('REJECTED',    'Rejected',    7, TRUE);

-- 12. Initial ticket priorities
INSERT INTO ticket_priorities (code, name, display_order)
VALUES
    ('LOW',      'Low',      1),
    ('MEDIUM',   'Medium',   2),
    ('HIGH',     'High',     3),
    ('CRITICAL', 'Critical', 4);

-- ============================================================
-- End of V1 migration
-- ============================================================
