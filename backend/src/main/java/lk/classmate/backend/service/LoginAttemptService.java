package lk.classmate.backend.service;

import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

// Password eka guess karanna (brute force) ba: email ekakata 15 minutes athulatha 5 parak waradunoth
// e email eka minutes 15kata lock karanawa. Memory eke witharai thiyenne (server eka restart unoth reset).
@Service
public class LoginAttemptService {

    public static final int MAX_FAILURES = 5;
    public static final Duration LOCK_TIME = Duration.ofMinutes(15);
    private static final int MAX_TRACKED = 10_000;

    private record Attempts(int failures, Instant firstFailureAt, Instant lockedUntil) {}

    private final Map<String, Attempts> attempts = new ConcurrentHashMap<>();
    private final Clock clock;

    public LoginAttemptService() {
        this(Clock.systemUTC());
    }

    // Tests walata welawa control karanna
    LoginAttemptService(Clock clock) {
        this.clock = clock;
    }

    public boolean isLocked(String email) {
        Attempts a = attempts.get(email);
        if (a == null || a.lockedUntil() == null) return false;
        if (clock.instant().isBefore(a.lockedUntil())) return true;
        attempts.remove(email, a);   // lock eka iwarai
        return false;
    }

    public void loginFailed(String email) {
        Instant now = clock.instant();
        if (attempts.size() >= MAX_TRACKED) removeExpired(now);
        attempts.compute(email, (key, a) -> {
            // Parana (window eken eliye) failures gananata ganne naha
            if (a == null || a.firstFailureAt().plus(LOCK_TIME).isBefore(now)) {
                a = new Attempts(0, now, null);
            }
            int failures = a.failures() + 1;
            Instant lockedUntil = failures >= MAX_FAILURES ? now.plus(LOCK_TIME) : null;
            return new Attempts(failures, a.firstFailureAt(), lockedUntil);
        });
    }

    public void loginSucceeded(String email) {
        attempts.remove(email);
    }

    private void removeExpired(Instant now) {
        attempts.entrySet().removeIf(e -> {
            Attempts a = e.getValue();
            Instant end = a.lockedUntil() != null ? a.lockedUntil() : a.firstFailureAt().plus(LOCK_TIME);
            return end.isBefore(now);
        });
    }
}
