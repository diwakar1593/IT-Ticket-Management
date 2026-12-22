
package com.itticket.mapper;

import com.itticket.dto.response.DepartmentResponse;
import com.itticket.entity.Department;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Unit tests for DepartmentMapper.
 *
 * Verifies that Department entities are correctly
 * converted into DepartmentResponse DTOs.
 */
class DepartmentMapperTest {

    private DepartmentMapper departmentMapper;

    @BeforeEach
    void setUp() {
        departmentMapper = new DepartmentMapper();
    }

    @Test
    void shouldReturnNullWhenDepartmentIsNull() {

        // Act
        DepartmentResponse response = departmentMapper.toResponse(null);

        // Assert
        assertNull(response);
    }

    @Test
    void shouldConvertDepartmentEntityToResponse() {

        // Arrange
        Department department = new Department("IT Support", "Handles IT support requests");

        department.setActive(true);

        // Act
        DepartmentResponse response = departmentMapper.toResponse(department);

        // Assert
        assertNotNull(response);
        assertEquals("IT Support", response.name());
        assertEquals(
                "Handles IT support requests",
                response.description());
        assertTrue(response.active());
    }

    @Test
    void shouldMapInactiveDepartmentCorrectly() {

        // Arrange
        Department department = new Department("Finance", "Finance department");

        department.setActive(false);

        // Act
        DepartmentResponse response = departmentMapper.toResponse(department);

        // Assert
        assertNotNull(response);
        assertEquals("Finance", response.name());
        assertFalse(response.active());
    }

    @Test
    void shouldMapDepartmentWithNullDescription() {

        // Arrange
        Department department = new Department("Human Resources", null);

        // Act
        DepartmentResponse response = departmentMapper.toResponse(department);

        // Assert
        assertNotNull(response);
        assertEquals("Human Resources", response.name());
        assertNull(response.description());
    }
}
