package com.itticket.enums;

/**
 * Defines the roles available in the IT Ticket Management System.
 *
 * These values must match the chk_user_role constraint
 * defined in the V1 Flyway migration.
 */
public enum UserRole {

    EMPLOYEE,

    SUPPORT_ENGINEER,

    ADMIN,

    MANAGER
}