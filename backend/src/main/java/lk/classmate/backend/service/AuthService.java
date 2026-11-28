package lk.classmate.backend.service;

import lk.classmate.backend.dto.*;
import lk.classmate.backend.entity.User;
import lk.classmate.backend.repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.util.Optional;

@Service
public class AuthService {

    // BCrypt eka palamu bytes 72 witharai balanne (characters nemei - "අ" wage akurak bytes 3i)
    static final int MAX_PASSWORD_BYTES = 72;
    private static final String INVALID_LOGIN = "Invalid email or password";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final LoginAttemptService loginAttempts;
    // Naththa email ekakata unath BCrypt check ekak karanawa - ethakota response time eken
    // "me email eka register wela da" kiyala hoyanna ba
    private final String dummyHash;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder,
                       JwtService jwtService, LoginAttemptService loginAttempts) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.loginAttempts = loginAttempts;
        this.dummyHash = passwordEncoder.encode("dummy-password-for-timing");
    }

    public UserResponse register(RegisterRequest req) {
        String email = normalize(req.email());
        if (tooLong(req.password())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password is too long");
        }
        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }
        User user = new User();
        user.setName(req.name().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(req.role());
        try {
            return UserResponse.from(userRepository.save(user));
        } catch (DataIntegrityViolationException ex) {
            // Ekama email eken requests dekak ekama welawe awoth (unique constraint eka)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }
    }

    public AuthResponse login(LoginRequest req) {
        String email = normalize(req.email());
        if (loginAttempts.isLocked(email)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Too many failed login attempts. Try again in "
                            + LoginAttemptService.LOCK_TIME.toMinutes() + " minutes.");
        }

        Optional<User> found = userRepository.findByEmail(email);
        boolean ok;
        if (tooLong(req.password())) {
            ok = false;   // BCrypt ekata yawanne naha (72 bytes walata wada nam exception ekak enawa)
        } else if (found.isPresent()) {
            ok = passwordEncoder.matches(req.password(), found.get().getPasswordHash());
        } else {
            passwordEncoder.matches(req.password(), dummyHash);
            ok = false;
        }

        if (!ok) {
            loginAttempts.loginFailed(email);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, INVALID_LOGIN);
        }
        loginAttempts.loginSucceeded(email);
        User user = found.get();
        return new AuthResponse(jwtService.generateToken(user), UserResponse.from(user));
    }

    private static String normalize(String email) {
        return email.trim().toLowerCase();
    }

    private static boolean tooLong(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES;
    }
}
