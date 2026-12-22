
package com.itticket.exception;

import com.itticket.dto.response.ApiErrorResponse;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import org.springframework.web.server.ResponseStatusException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;

import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.access.AccessDeniedException;

import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Centralized exception handler for REST APIs.
 *
 * Converts application exceptions into consistent JSON responses.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

        private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

        /**
         * Handles resources that do not exist.
         * HTTP 404 - NOT FOUND
         */
        @ExceptionHandler(ResourceNotFoundException.class)
        public ResponseEntity<ApiErrorResponse> handleResourceNotFound(
                        ResourceNotFoundException exception,
                        HttpServletRequest request) {

                return buildResponse(
                                HttpStatus.NOT_FOUND,
                                exception.getMessage(),
                                request.getRequestURI(),
                                Map.of());
        }

        /**
         * Handles business rule violations.
         * HTTP 400 - BAD REQUEST
         */
        @ExceptionHandler(BusinessException.class)
        public ResponseEntity<ApiErrorResponse> handleBusinessException(
                        BusinessException exception,
                        HttpServletRequest request) {

                return buildResponse(
                                HttpStatus.BAD_REQUEST,
                                exception.getMessage(),
                                request.getRequestURI(),
                                Map.of());
        }

        /**
         * Handles DTO validation failures.
         * Example: @NotBlank, @NotNull, @Size.
         * HTTP 400 - BAD REQUEST
         */
        @ExceptionHandler(MethodArgumentNotValidException.class)
        public ResponseEntity<ApiErrorResponse> handleValidationErrors(
                        MethodArgumentNotValidException exception,
                        HttpServletRequest request) {

                Map<String, String> validationErrors = new LinkedHashMap<>();

                for (FieldError fieldError : exception.getBindingResult().getFieldErrors()) {

                        validationErrors.put(
                                        fieldError.getField(),
                                        fieldError.getDefaultMessage());
                }

                return buildResponse(
                                HttpStatus.BAD_REQUEST,
                                "Request validation failed",
                                request.getRequestURI(),
                                validationErrors);
        }

        /**
         * Handles method parameter validation failures.
         * Example: @Min, @Max on request parameters.
         * HTTP 400 - BAD REQUEST
         */
        @ExceptionHandler(ConstraintViolationException.class)
        public ResponseEntity<ApiErrorResponse> handleConstraintViolation(
                        ConstraintViolationException exception,
                        HttpServletRequest request) {

                Map<String, String> validationErrors = new LinkedHashMap<>();

                for (ConstraintViolation<?> violation : exception.getConstraintViolations()) {

                        validationErrors.put(
                                        violation.getPropertyPath().toString(),
                                        violation.getMessage());
                }

                return buildResponse(
                                HttpStatus.BAD_REQUEST,
                                "Request parameter validation failed",
                                request.getRequestURI(),
                                validationErrors);
        }

        /**
         * Handles malformed JSON request bodies.
         * HTTP 400 - BAD REQUEST
         */
        @ExceptionHandler(HttpMessageNotReadableException.class)
        public ResponseEntity<ApiErrorResponse> handleInvalidJson(
                        HttpMessageNotReadableException exception,
                        HttpServletRequest request) {

                return buildResponse(
                                HttpStatus.BAD_REQUEST,
                                "Invalid or malformed JSON request",
                                request.getRequestURI(),
                                Map.of());
        }

        /**
         * Handles invalid parameter types.
         * Example: passing text instead of a UUID.
         * HTTP 400 - BAD REQUEST
         */
        @ExceptionHandler(MethodArgumentTypeMismatchException.class)
        public ResponseEntity<ApiErrorResponse> handleTypeMismatch(
                        MethodArgumentTypeMismatchException exception,
                        HttpServletRequest request) {

                return buildResponse(
                                HttpStatus.BAD_REQUEST,
                                "Invalid value for parameter: " + exception.getName(),
                                request.getRequestURI(),
                                Map.of());
        }

        /**
         * Handles authorization failures.
         * HTTP 403 - FORBIDDEN
         *
         * The user is authenticated but does not have
         * sufficient permissions to perform the operation.
         */
        @ExceptionHandler(AccessDeniedException.class)
        public ResponseEntity<ApiErrorResponse> handleAccessDeniedException(
                        AccessDeniedException exception,
                        HttpServletRequest request) {

                return buildResponse(
                                HttpStatus.FORBIDDEN,
                                "You do not have permission to perform this operation",
                                request.getRequestURI(),
                                Map.of());
        }

        /**
         * Handles exceptions carrying an explicit HTTP status.
         * Preserves the status specified by the controller.
         */
        @ExceptionHandler(ResponseStatusException.class)
        public ResponseEntity<ApiErrorResponse> handleResponseStatusException(
                        ResponseStatusException exception,
                        HttpServletRequest request) {

                HttpStatus status = HttpStatus.valueOf(exception.getStatusCode().value());

                return buildResponse(
                                status,
                                exception.getReason() != null
                                                ? exception.getReason()
                                                : status.getReasonPhrase(),
                                request.getRequestURI(),
                                Map.of());
        }

        /**
         * Handles unexpected application errors.
         * HTTP 500 - INTERNAL SERVER ERROR
         *
         * Internal exception details are logged but not exposed
         * to API clients.
         */
        @ExceptionHandler(Exception.class)
        public ResponseEntity<ApiErrorResponse> handleUnexpectedException(
                        Exception exception,
                        HttpServletRequest request) {

                log.error(
                                "Unexpected error while processing request: {}",
                                request.getRequestURI(),
                                exception);

                return buildResponse(
                                HttpStatus.INTERNAL_SERVER_ERROR,
                                "An unexpected internal server error occurred",
                                request.getRequestURI(),
                                Map.of());
        }

        /**
         * Creates a standard error response.
         */
        private ResponseEntity<ApiErrorResponse> buildResponse(
                        HttpStatus status,
                        String message,
                        String path,
                        Map<String, String> validationErrors) {

                ApiErrorResponse response = new ApiErrorResponse(
                                OffsetDateTime.now(),
                                status.value(),
                                status.getReasonPhrase(),
                                message,
                                path,
                                validationErrors);

                return ResponseEntity
                                .status(status)
                                .body(response);
        }

        @ExceptionHandler(AuthenticationException.class)
        public ResponseEntity<ApiErrorResponse> handleAuthenticationException(
                        AuthenticationException exception,
                        HttpServletRequest request) {

                ApiErrorResponse response = new ApiErrorResponse(
                                OffsetDateTime.now(),
                                HttpStatus.UNAUTHORIZED.value(),
                                "Unauthorized",
                                "Invalid email or password",
                                request.getRequestURI(),
                                Map.of());

                return ResponseEntity
                                .status(HttpStatus.UNAUTHORIZED)
                                .body(response);
        }

}
