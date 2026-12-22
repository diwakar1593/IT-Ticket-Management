package com.itticket.mapper;

import com.itticket.dto.response.UserResponse;
import com.itticket.entity.AppUser;
import com.itticket.mapper.UserMapper;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class UserMapperTest {

    private UserMapper userMapper;

    @BeforeEach
    void setUp() {
        userMapper = new UserMapper();
    }

    @Test
    void shouldReturnNullWhenUserIsNull() {

        UserResponse response = userMapper.toResponse(null);

        assertNull(response);
    }

    @Test
    void shouldMapUserWithoutDepartment() {

        AppUser user = new AppUser(
                "EMP101",
                "Test Employee",
                "employee@example.com",
                "encoded-password",
                com.itticket.enums.UserRole.EMPLOYEE,
                null
        );

        UserResponse response = userMapper.toResponse(user);

        assertNotNull(response);
        assertEquals("EMP101", response.employeeId());
        assertEquals("Test Employee", response.fullName());
        assertEquals("employee@example.com", response.email());
        assertEquals(
                com.itticket.enums.UserRole.EMPLOYEE,
                response.role()
        );
        assertNull(response.departmentId());
        assertNull(response.departmentName());
    }

    @Test
    void shouldNotExposePasswordHash() {

        AppUser user = new AppUser(
                "EMP102",
                "Security Test",
                "security@example.com",
                "secret-bcrypt-hash",
                com.itticket.enums.UserRole.EMPLOYEE,
                null
        );

        UserResponse response = userMapper.toResponse(user);

        assertNotNull(response);

        // UserResponse must never expose password information.
        assertFalse(
                response.toString().contains("secret-bcrypt-hash")
        );
    }
}