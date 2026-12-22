
package com.itticket.repository;

import com.itticket.entity.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

/**
 * Repository for AppUser entity.
 *
 * Provides database operations for application users.
 */
public interface AppUserRepository extends JpaRepository<AppUser, UUID> {

    // Find a user by email, ignoring uppercase/lowercase differences.
    Optional<AppUser> findByEmailIgnoreCase(String email);

    // Check whether an email already exists.
    boolean existsByEmailIgnoreCase(String email);

    // Check whether an email belongs to another user.
    boolean existsByEmailIgnoreCaseAndIdNot(String email, UUID id);

    // Check whether an employee ID already exists.
    boolean existsByEmployeeId(String employeeId);

    // Check whether an employee ID belongs to another user.
    boolean existsByEmployeeIdAndIdNot(String employeeId, UUID id);
}
