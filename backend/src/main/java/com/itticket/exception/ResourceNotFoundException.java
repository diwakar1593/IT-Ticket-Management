package com.itticket.exception;

/**
 * Exception thrown when a requested database resource does not exist.
 */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }
}