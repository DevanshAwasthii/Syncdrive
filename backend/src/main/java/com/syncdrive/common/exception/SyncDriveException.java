package com.syncdrive.common.exception;

import org.springframework.http.HttpStatus;

public class SyncDriveException extends RuntimeException {

    private final HttpStatus status;

    public SyncDriveException(String message, HttpStatus status) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}