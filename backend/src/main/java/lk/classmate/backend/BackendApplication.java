package lk.classmate.backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import java.time.ZoneId;
import java.util.TimeZone;

@SpringBootApplication
public class BackendApplication {

	public static void main(String[] args) {
		// Docker container eka UTC. Ehema unoth Sri Lanka welawen 00:00 - 05:30 athara "ada" dawasa
		// server ekata "heta" wenawa, attendance mark karanna denne naha. E nisa app eke time zone eka set karanawa.
		String zone = System.getenv().getOrDefault("APP_TIMEZONE", "Asia/Colombo");
		TimeZone.setDefault(TimeZone.getTimeZone(ZoneId.of(zone)));
		SpringApplication.run(BackendApplication.class, args);
	}

}
