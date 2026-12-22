
package com.itticket.mapper;

import com.itticket.dto.response.UserResponse;
import com.itticket.entity.AppUser;
import com.itticket.entity.Department;
import org.springframework.stereotype.Component;

@Component
public class UserMapper {

    public UserResponse toResponse(AppUser user) {

        if (user == null) {
            return null;
        }

        Department department = user.getDepartment();

        return new UserResponse(
                user.getId(),
                user.getEmployeeId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                department != null ? department.getId() : null,
                department != null ? department.getName() : null,
                user.isActive(),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}
