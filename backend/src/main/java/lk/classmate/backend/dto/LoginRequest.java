package lk.classmate.backend.dto;

import jakarta.validation.constraints.*;

public record LoginRequest(
        @NotBlank(message = "Email is required")
        @Email(message = "Enter a valid email address")
        @Size(max = 255, message = "Email is too long")
        String email,

        // Loku strings BCrypt ekata yawanne nathi wenna
        @NotBlank(message = "Password is required")
        @Size(max = 128, message = "Password is too long")
        String password
) {}
