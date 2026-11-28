package kernelitos.backend;

import org.springframework.http.HttpStatus;

final class ApiError extends RuntimeException {
    final HttpStatus status;
    final String code;

    private ApiError(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    static ApiError error(HttpStatus status, String code, String message) {
        return new ApiError(status, code, message);
    }
}
