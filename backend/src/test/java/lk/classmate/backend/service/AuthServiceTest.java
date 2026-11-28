package lk.classmate.backend.service;

import lk.classmate.backend.dto.LoginRequest;
import lk.classmate.backend.dto.RegisterRequest;
import lk.classmate.backend.entity.Role;
import lk.classmate.backend.entity.User;
import lk.classmate.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock UserRepository userRepository;
    @Mock JwtService jwtService;

    // Real BCrypt (strength 4 - tests ikman wenna) saha real login limiter
    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private LoginAttemptService loginAttempts;
    private AuthService authService;

    private static final String EMAIL = "kasun@test.com";
    private static final String PASSWORD = "Secret#123";
    private User kasun;

    @BeforeEach
    void setUp() {
        loginAttempts = new LoginAttemptService();
        authService = new AuthService(userRepository, encoder, jwtService, loginAttempts);

        kasun = new User();
        kasun.setId(2L);
        kasun.setName("Kasun");
        kasun.setEmail(EMAIL);
        kasun.setRole(Role.STUDENT);
        kasun.setPasswordHash(encoder.encode(PASSWORD));
    }

    @Test
    void login_returnsToken_forCorrectPassword() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(kasun));
        when(jwtService.generateToken(kasun)).thenReturn("token-123");

        var res = authService.login(new LoginRequest(" Kasun@Test.com ", PASSWORD));

        assertEquals("token-123", res.token());
        assertEquals("Kasun", res.user().name());
    }

    @Test
    void login_returns401_forWrongPassword() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(kasun));

        var ex = assertThrows(ResponseStatusException.class,
                () -> authService.login(new LoginRequest(EMAIL, "Wrong#123")));

        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatusCode());
        verify(jwtService, never()).generateToken(any());
    }

    @Test
    void login_givesSameMessage_forUnknownEmail() {
        when(userRepository.findByEmail("nobody@test.com")).thenReturn(Optional.empty());

        var ex = assertThrows(ResponseStatusException.class,
                () -> authService.login(new LoginRequest("nobody@test.com", PASSWORD)));

        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatusCode());
        assertEquals("Invalid email or password", ex.getReason());
    }

    @Test
    void login_locksAccount_afterTooManyFailures() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(kasun));
        for (int i = 0; i < LoginAttemptService.MAX_FAILURES; i++) {
            assertThrows(ResponseStatusException.class,
                    () -> authService.login(new LoginRequest(EMAIL, "Wrong#123")));
        }

        // Correct password ekath dan reject wenawa (lock eka iwara wenakan)
        var ex = assertThrows(ResponseStatusException.class,
                () -> authService.login(new LoginRequest(EMAIL, PASSWORD)));

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, ex.getStatusCode());
        verify(jwtService, never()).generateToken(any());
    }

    @Test
    void login_rejectsPasswordLongerThan72Bytes_withoutError() {
        when(userRepository.findByEmail(EMAIL)).thenReturn(Optional.of(kasun));
        String longPassword = "අ".repeat(30);   // characters 30 - eth UTF-8 bytes 90

        var ex = assertThrows(ResponseStatusException.class,
                () -> authService.login(new LoginRequest(EMAIL, longPassword)));

        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatusCode());
    }

    @Test
    void register_returns409_whenEmailAlreadyUsed() {
        when(userRepository.existsByEmail(EMAIL)).thenReturn(true);

        var ex = assertThrows(ResponseStatusException.class, () -> authService.register(
                new RegisterRequest("Kasun", "KASUN@test.com", PASSWORD, Role.STUDENT)));

        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
        verify(userRepository, never()).save(any());
    }

    @Test
    void register_returns400_whenPasswordIsOver72Bytes() {
        var ex = assertThrows(ResponseStatusException.class, () -> authService.register(
                new RegisterRequest("Kasun", EMAIL, "Aa1#" + "අ".repeat(25), Role.STUDENT)));

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        verify(userRepository, never()).save(any());
    }
}
