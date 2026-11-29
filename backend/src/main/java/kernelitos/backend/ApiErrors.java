package kernelitos.backend;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import java.util.UUID;

@RestControllerAdvice
class ApiErrors {
    @ExceptionHandler(ApiError.class)
    ResponseEntity<Body> applicationError(ApiError error) {
        return ResponseEntity.status(error.status).body(body(error.code, error.getMessage()));
    }

    @ExceptionHandler({MethodArgumentNotValidException.class, HttpMessageNotReadableException.class,
        MethodArgumentTypeMismatchException.class, MissingServletRequestPartException.class})
    ResponseEntity<Body> invalidInput() {
        return ResponseEntity.badRequest().body(body("INVALID_REQUEST", "Los datos de la solicitud son inválidos"));
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    ResponseEntity<Body> uploadTooLarge() {
        return ResponseEntity.status(413).body(body("IMAGE_TOO_LARGE", "La imagen supera 2 MB"));
    }

    static Body body(String code, String message) {
        return new Body(code, message, UUID.randomUUID().toString());
    }

    record Body(String code, String message, String requestId) {}
}
