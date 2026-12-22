
package com.itticket.repository;

import com.itticket.entity.Department;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

/**
 * Repository for Department entity.
 *
 * JpaRepository provides built-in database operations:
 * save()
 * findById()
 * findAll()
 * deleteById()
 * existsById()
 * count()
 *
 * No implementation class is required.
 * Spring Data JPA generates it automatically.
 */
public interface DepartmentRepository extends JpaRepository<Department, UUID> {

        /**
         * Checks whether a department with the given name already exists,
         * ignoring uppercase and lowercase differences.
         */
        boolean existsByNameIgnoreCase(String name);

        /**
         * Checks whether another department already uses this name.
         * Excludes the department currently being updated.
         */
        boolean existsByNameIgnoreCaseAndIdNot(String name, UUID id);
}
