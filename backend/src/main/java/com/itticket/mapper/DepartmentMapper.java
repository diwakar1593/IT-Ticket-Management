
package com.itticket.mapper;

import com.itticket.dto.response.DepartmentResponse;
import com.itticket.entity.Department;
import org.springframework.stereotype.Component;

/**
 * Mapper responsible for converting Department entities
 * into DepartmentResponse DTOs.
 *
 * Keeps entity-to-response conversion separate from
 * controllers and service classes.
 */
@Component
public class DepartmentMapper {

    /**
     * Converts a Department entity into a DepartmentResponse.
     *
     * @param department Department entity retrieved from the database
     * @return DepartmentResponse DTO
     */
    public DepartmentResponse toResponse(Department department) {

        // Handle null input safely.
        if (department == null) {
            return null;
        }

        return new DepartmentResponse(
            department.getId(),
            department.getName(),
            department.getDescription(),
            department.isActive(),
            department.getCreatedAt(),
            department.getUpdatedAt()
        );
    }
}
