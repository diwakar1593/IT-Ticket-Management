
package com.itticket.service;

import com.itticket.dto.request.UserCreateRequest;
import com.itticket.dto.request.UserStatusRequest;
import com.itticket.dto.request.UserUpdateRequest;
import com.itticket.dto.response.UserResponse;
import com.itticket.entity.AppUser;
import com.itticket.entity.Department;
import com.itticket.enums.UserRole;
import com.itticket.exception.BusinessException;
import com.itticket.exception.ResourceNotFoundException;
import com.itticket.mapper.UserMapper;
import com.itticket.repository.AppUserRepository;
import com.itticket.repository.DepartmentRepository;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private AppUserRepository appUserRepository;

    @Mock
    private DepartmentRepository departmentRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    private UserMapper userMapper;

    private UserService userService;

    @BeforeEach
    void setUp() {

        userMapper = new UserMapper();

        userService = new UserService(
                appUserRepository,
                departmentRepository,
                userMapper,
                passwordEncoder
        );
    }

    // ---------------------------------------------------------
    // CREATE USER TESTS
    // ---------------------------------------------------------

    @Test
    void shouldCreateUserSuccessfully() {

        // Arrange
        UserCreateRequest request = createRequest();

        when(appUserRepository.existsByEmployeeId("EMP101"))
                .thenReturn(false);

        when(appUserRepository.existsByEmailIgnoreCase("user@test.com"))
                .thenReturn(false);

        when(passwordEncoder.encode("StrongPassword@123"))
                .thenReturn("encoded-password");

        when(appUserRepository.save(any(AppUser.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        // Act
        UserResponse response = userService.createUser(request);

        // Assert
        assertNotNull(response);
        assertEquals("EMP101", response.employeeId());
        assertEquals("Test User", response.fullName());
        assertEquals("user@test.com", response.email());
        assertEquals(UserRole.EMPLOYEE, response.role());
        assertTrue(response.active());

        // Verify password encoding.
        verify(passwordEncoder).encode("StrongPassword@123");

        // Verify user was saved.
        verify(appUserRepository).save(any(AppUser.class));
    }

    @Test
    void shouldStoreEncodedPasswordInsteadOfPlainText() {

        // Arrange
        UserCreateRequest request = createRequest();

        when(appUserRepository.existsByEmployeeId("EMP101"))
                .thenReturn(false);

        when(appUserRepository.existsByEmailIgnoreCase("user@test.com"))
                .thenReturn(false);

        when(passwordEncoder.encode("StrongPassword@123"))
                .thenReturn("bcrypt-hash");

        when(appUserRepository.save(any(AppUser.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        ArgumentCaptor<AppUser> captor =
                ArgumentCaptor.forClass(AppUser.class);

        // Act
        userService.createUser(request);

        // Assert
        verify(appUserRepository).save(captor.capture());

        AppUser savedUser = captor.getValue();

        assertEquals("bcrypt-hash", savedUser.getPasswordHash());
        assertNotEquals(
                "StrongPassword@123",
                savedUser.getPasswordHash()
        );
    }

    @Test
    void shouldTrimUserDetailsBeforeSaving() {

        // Arrange
        UserCreateRequest request = createRequest();

        request.setEmployeeId(" EMP101 ");
        request.setFullName(" Test User ");
        request.setEmail(" user@test.com ");

        when(appUserRepository.existsByEmployeeId("EMP101"))
                .thenReturn(false);

        when(appUserRepository.existsByEmailIgnoreCase("user@test.com"))
                .thenReturn(false);

        when(passwordEncoder.encode("StrongPassword@123"))
                .thenReturn("encoded-password");

        when(appUserRepository.save(any(AppUser.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        // Act
        UserResponse response = userService.createUser(request);

        // Assert
        assertEquals("EMP101", response.employeeId());
        assertEquals("Test User", response.fullName());
        assertEquals("user@test.com", response.email());
    }

    @Test
    void shouldThrowExceptionWhenEmployeeIdAlreadyExists() {

        // Arrange
        UserCreateRequest request = createRequest();

        when(appUserRepository.existsByEmployeeId("EMP101"))
                .thenReturn(true);

        // Act and Assert
        assertThrows(
                BusinessException.class,
                () -> userService.createUser(request)
        );

        verify(appUserRepository, never()).save(any(AppUser.class));
        verify(passwordEncoder, never()).encode(anyString());
    }

    @Test
    void shouldThrowExceptionWhenEmailAlreadyExists() {

        // Arrange
        UserCreateRequest request = createRequest();

        when(appUserRepository.existsByEmployeeId("EMP101"))
                .thenReturn(false);

        when(appUserRepository.existsByEmailIgnoreCase("user@test.com"))
                .thenReturn(true);

        // Act and Assert
        assertThrows(
                BusinessException.class,
                () -> userService.createUser(request)
        );

        verify(appUserRepository, never()).save(any(AppUser.class));
        verify(passwordEncoder, never()).encode(anyString());
    }

    @Test
    void shouldCreateUserWithoutEmployeeId() {

        // Arrange
        UserCreateRequest request = createRequest();
        request.setEmployeeId(" ");

        when(appUserRepository.existsByEmailIgnoreCase("user@test.com"))
                .thenReturn(false);

        when(passwordEncoder.encode("StrongPassword@123"))
                .thenReturn("encoded-password");

        when(appUserRepository.save(any(AppUser.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        // Act
        UserResponse response = userService.createUser(request);

        // Assert
        assertNotNull(response);
        assertNull(response.employeeId());

        verify(appUserRepository, never())
                .existsByEmployeeId(anyString());
    }

    @Test
    void shouldCreateUserWithoutDepartment() {

        // Arrange
        UserCreateRequest request = createRequest();

        request.setDepartmentId(null);

        when(appUserRepository.existsByEmployeeId("EMP101"))
                .thenReturn(false);

        when(appUserRepository.existsByEmailIgnoreCase("user@test.com"))
                .thenReturn(false);

        when(passwordEncoder.encode("StrongPassword@123"))
                .thenReturn("encoded-password");

        when(appUserRepository.save(any(AppUser.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        // Act
        UserResponse response = userService.createUser(request);

        // Assert
        assertNotNull(response);
        assertNull(response.departmentId());
        assertNull(response.departmentName());

        verify(departmentRepository, never())
                .findById(any(UUID.class));
    }

    @Test
    void shouldRejectUserWhenDepartmentDoesNotExist() {

        // Arrange
        UserCreateRequest request = createRequest();

        UUID departmentId = UUID.randomUUID();
        request.setDepartmentId(departmentId);

        when(appUserRepository.existsByEmployeeId("EMP101"))
                .thenReturn(false);

        when(appUserRepository.existsByEmailIgnoreCase("user@test.com"))
                .thenReturn(false);

        when(departmentRepository.findById(departmentId))
                .thenReturn(Optional.empty());

        // Act and Assert
        assertThrows(
                ResourceNotFoundException.class,
                () -> userService.createUser(request)
        );

        verify(appUserRepository, never()).save(any(AppUser.class));
    }

    @Test
    void shouldRejectUserWhenDepartmentIsInactive() {

        // Arrange
        UserCreateRequest request = createRequest();

        UUID departmentId = UUID.randomUUID();
        request.setDepartmentId(departmentId);

        Department department =
                new Department("Finance", "Finance department");

        department.setActive(false);

        when(appUserRepository.existsByEmployeeId("EMP101"))
                .thenReturn(false);

        when(appUserRepository.existsByEmailIgnoreCase("user@test.com"))
                .thenReturn(false);

        when(departmentRepository.findById(departmentId))
                .thenReturn(Optional.of(department));

        // Act and Assert
        assertThrows(
                BusinessException.class,
                () -> userService.createUser(request)
        );

        verify(appUserRepository, never()).save(any(AppUser.class));
    }

    // ---------------------------------------------------------
    // GET USER TESTS
    // ---------------------------------------------------------

    @Test
    void shouldRetrieveUserByIdSuccessfully() {

        // Arrange
        UUID userId = UUID.randomUUID();

        AppUser user = createUserEntity();

        when(appUserRepository.findById(userId))
                .thenReturn(Optional.of(user));

        // Act
        UserResponse response = userService.getUserById(userId);

        // Assert
        assertNotNull(response);
        assertEquals("EMP101", response.employeeId());
        assertEquals("Test User", response.fullName());
        assertEquals("user@test.com", response.email());

        verify(appUserRepository).findById(userId);
    }

    @Test
    void shouldThrowExceptionWhenUserDoesNotExist() {

        // Arrange
        UUID userId = UUID.randomUUID();

        when(appUserRepository.findById(userId))
                .thenReturn(Optional.empty());

        // Act and Assert
        assertThrows(
                ResourceNotFoundException.class,
                () -> userService.getUserById(userId)
        );
    }

    @Test
    void shouldRetrieveAllUsersWithPagination() {

        // Arrange
        AppUser user1 = createUserEntity();

        AppUser user2 = new AppUser(
                "EMP102",
                "Another User",
                "another@test.com",
                "encoded-password",
                UserRole.SUPPORT_ENGINEER,
                null
        );

        PageRequest pageable = PageRequest.of(0, 10);

        Page<AppUser> userPage = new PageImpl<>(
                List.of(user1, user2),
                pageable,
                2
        );

        when(appUserRepository.findAll(pageable))
                .thenReturn(userPage);

        // Act
        Page<UserResponse> response =
                userService.getAllUsers(pageable);

        // Assert
        assertNotNull(response);
        assertEquals(2, response.getTotalElements());
        assertEquals(2, response.getContent().size());

        assertEquals(
                "Test User",
                response.getContent().get(0).fullName()
        );

        assertEquals(
                "Another User",
                response.getContent().get(1).fullName()
        );

        verify(appUserRepository).findAll(pageable);
    }

    @Test
    void shouldReturnEmptyPageWhenNoUsersExist() {

        // Arrange
        PageRequest pageable = PageRequest.of(0, 10);

        when(appUserRepository.findAll(pageable))
                .thenReturn(new PageImpl<>(List.of(), pageable, 0));

        // Act
        Page<UserResponse> response =
                userService.getAllUsers(pageable);

        // Assert
        assertNotNull(response);
        assertTrue(response.isEmpty());
        assertEquals(0, response.getTotalElements());
    }

    // ---------------------------------------------------------
    // UPDATE USER TESTS
    // ---------------------------------------------------------

    @Test
    void shouldUpdateUserSuccessfully() {

        // Arrange
        UUID userId = UUID.randomUUID();

        AppUser user = createUserEntity();

        UserUpdateRequest request = createUpdateRequest();

        when(appUserRepository.findById(userId))
                .thenReturn(Optional.of(user));

        when(appUserRepository.existsByEmployeeIdAndIdNot(
                "EMP101", userId))
                .thenReturn(false);

        when(appUserRepository.existsByEmailIgnoreCaseAndIdNot(
                "updated@test.com", userId))
                .thenReturn(false);

        when(appUserRepository.save(any(AppUser.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        // Act
        UserResponse response =
                userService.updateUser(userId, request);

        // Assert
        assertNotNull(response);
        assertEquals("Updated User", response.fullName());
        assertEquals("updated@test.com", response.email());
        assertEquals(UserRole.MANAGER, response.role());

        verify(appUserRepository).save(user);
    }

    @Test
    void shouldThrowExceptionWhenUpdatingUnknownUser() {

        // Arrange
        UUID userId = UUID.randomUUID();

        UserUpdateRequest request = createUpdateRequest();

        when(appUserRepository.findById(userId))
                .thenReturn(Optional.empty());

        // Act and Assert
        assertThrows(
                ResourceNotFoundException.class,
                () -> userService.updateUser(userId, request)
        );

        verify(appUserRepository, never()).save(any(AppUser.class));
    }

    @Test
    void shouldRejectDuplicateEmailDuringUpdate() {

        // Arrange
        UUID userId = UUID.randomUUID();

        AppUser user = createUserEntity();

        UserUpdateRequest request = createUpdateRequest();

        when(appUserRepository.findById(userId))
                .thenReturn(Optional.of(user));

        when(appUserRepository.existsByEmployeeIdAndIdNot(
                "EMP101", userId))
                .thenReturn(false);

        when(appUserRepository.existsByEmailIgnoreCaseAndIdNot(
                "updated@test.com", userId))
                .thenReturn(true);

        // Act and Assert
        assertThrows(
                BusinessException.class,
                () -> userService.updateUser(userId, request)
        );

        verify(appUserRepository, never()).save(any(AppUser.class));
    }

    @Test
    void shouldRejectDuplicateEmployeeIdDuringUpdate() {

        // Arrange
        UUID userId = UUID.randomUUID();

        AppUser user = createUserEntity();

        UserUpdateRequest request = createUpdateRequest();

        when(appUserRepository.findById(userId))
                .thenReturn(Optional.of(user));

        when(appUserRepository.existsByEmployeeIdAndIdNot(
                "EMP101", userId))
                .thenReturn(true);

        // Act and Assert
        assertThrows(
                BusinessException.class,
                () -> userService.updateUser(userId, request)
        );

        verify(appUserRepository, never()).save(any(AppUser.class));
    }

    @Test
    void shouldPreservePasswordDuringProfileUpdate() {

        // Arrange
        UUID userId = UUID.randomUUID();

        AppUser user = createUserEntity();

        String originalPasswordHash = user.getPasswordHash();

        UserUpdateRequest request = createUpdateRequest();

        when(appUserRepository.findById(userId))
                .thenReturn(Optional.of(user));

        when(appUserRepository.existsByEmployeeIdAndIdNot(
                "EMP101", userId))
                .thenReturn(false);

        when(appUserRepository.existsByEmailIgnoreCaseAndIdNot(
                "updated@test.com", userId))
                .thenReturn(false);

        when(appUserRepository.save(any(AppUser.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        // Act
        userService.updateUser(userId, request);

        // Assert
        assertEquals(originalPasswordHash, user.getPasswordHash());

        verify(passwordEncoder, never()).encode(anyString());
    }

    // ---------------------------------------------------------
    // USER STATUS TESTS
    // ---------------------------------------------------------

    @Test
    void shouldDeactivateUserSuccessfully() {

        // Arrange
        UUID userId = UUID.randomUUID();

        AppUser user = createUserEntity();

        UserStatusRequest request = new UserStatusRequest();
        request.setActive(false);

        when(appUserRepository.findById(userId))
                .thenReturn(Optional.of(user));

        when(appUserRepository.save(any(AppUser.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        // Act
        UserResponse response =
                userService.updateUserStatus(userId, request);

        // Assert
        assertNotNull(response);
        assertFalse(response.active());

        verify(appUserRepository).save(user);
    }

    @Test
    void shouldActivateUserSuccessfully() {

        // Arrange
        UUID userId = UUID.randomUUID();

        AppUser user = createUserEntity();
        user.setActive(false);

        UserStatusRequest request = new UserStatusRequest();
        request.setActive(true);

        when(appUserRepository.findById(userId))
                .thenReturn(Optional.of(user));

        when(appUserRepository.save(any(AppUser.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        // Act
        UserResponse response =
                userService.updateUserStatus(userId, request);

        // Assert
        assertTrue(response.active());

        verify(appUserRepository).save(user);
    }

    @Test
    void shouldThrowExceptionWhenUpdatingStatusOfUnknownUser() {

        // Arrange
        UUID userId = UUID.randomUUID();

        UserStatusRequest request = new UserStatusRequest();
        request.setActive(false);

        when(appUserRepository.findById(userId))
                .thenReturn(Optional.empty());

        // Act and Assert
        assertThrows(
                ResourceNotFoundException.class,
                () -> userService.updateUserStatus(userId, request)
        );

        verify(appUserRepository, never()).save(any(AppUser.class));
    }

    // ---------------------------------------------------------
    // TEST DATA HELPERS
    // ---------------------------------------------------------

    private UserCreateRequest createRequest() {

        UserCreateRequest request = new UserCreateRequest();

        request.setEmployeeId("EMP101");
        request.setFullName("Test User");
        request.setEmail("user@test.com");
        request.setPassword("StrongPassword@123");
        request.setRole(UserRole.EMPLOYEE);

        return request;
    }

    private UserUpdateRequest createUpdateRequest() {

        UserUpdateRequest request = new UserUpdateRequest();

        request.setEmployeeId("EMP101");
        request.setFullName("Updated User");
        request.setEmail("updated@test.com");
        request.setRole(UserRole.MANAGER);

        return request;
    }

    private AppUser createUserEntity() {

        return new AppUser(
                "EMP101",
                "Test User",
                "user@test.com",
                "encoded-password",
                UserRole.EMPLOYEE,
                null
        );
    }
}
