
package com.itticket.repository;

import com.itticket.entity.AppUser;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

/**
 * Repository for AppUser entity.
 *
 * Provides database operations for application users.
 */
public interface AppUserRepository
        extends JpaRepository<AppUser, UUID> {

}
