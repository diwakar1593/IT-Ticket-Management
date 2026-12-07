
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
public interface DepartmentRepository
        extends JpaRepository<Department, UUID> {

}
