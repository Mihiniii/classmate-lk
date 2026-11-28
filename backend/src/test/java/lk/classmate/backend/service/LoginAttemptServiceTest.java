package lk.classmate.backend.service;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;

import static org.junit.jupiter.api.Assertions.*;

class LoginAttemptServiceTest {

    // Test eka athule welawa issarahata yawanna puluwan clock ekak
    private static class FakeClock extends Clock {
        private Instant now = Instant.parse("2026-11-28T10:00:00Z");
        void advance(Duration d) { now = now.plus(d); }
        @Override public Instant instant() { return now; }
        @Override public ZoneId getZone() { return ZoneId.of("UTC"); }
        @Override public Clock withZone(ZoneId zone) { return this; }
    }

    private final FakeClock clock = new FakeClock();
    private final LoginAttemptService service = new LoginAttemptService(clock);
    private static final String EMAIL = "kasun@test.com";

    @Test
    void locks_afterMaxFailures() {
        for (int i = 0; i < LoginAttemptService.MAX_FAILURES - 1; i++) service.loginFailed(EMAIL);
        assertFalse(service.isLocked(EMAIL));

        service.loginFailed(EMAIL);
        assertTrue(service.isLocked(EMAIL));
    }

    @Test
    void unlocks_afterLockTime() {
        for (int i = 0; i < LoginAttemptService.MAX_FAILURES; i++) service.loginFailed(EMAIL);
        clock.advance(LoginAttemptService.LOCK_TIME.plusSeconds(1));

        assertFalse(service.isLocked(EMAIL));
    }

    @Test
    void successfulLogin_resetsFailures() {
        for (int i = 0; i < LoginAttemptService.MAX_FAILURES - 1; i++) service.loginFailed(EMAIL);
        service.loginSucceeded(EMAIL);
        service.loginFailed(EMAIL);

        assertFalse(service.isLocked(EMAIL));
    }

    @Test
    void oldFailures_doNotCount() {
        for (int i = 0; i < LoginAttemptService.MAX_FAILURES - 1; i++) service.loginFailed(EMAIL);
        clock.advance(LoginAttemptService.LOCK_TIME.plusMinutes(1));
        service.loginFailed(EMAIL);

        assertFalse(service.isLocked(EMAIL));
    }

    @Test
    void otherEmails_areNotAffected() {
        for (int i = 0; i < LoginAttemptService.MAX_FAILURES; i++) service.loginFailed(EMAIL);

        assertFalse(service.isLocked("nimal@test.com"));
    }
}
