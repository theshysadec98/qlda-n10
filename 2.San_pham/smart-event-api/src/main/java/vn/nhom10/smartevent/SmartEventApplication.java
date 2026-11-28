package vn.nhom10.smartevent;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/** Entry point of the SmartEvent REST API. */
@SpringBootApplication
public class SmartEventApplication {

    /**
     * Starts the application.
     *
     * @param args command-line arguments
     */
    public static void main(String[] args) {
        SpringApplication.run(SmartEventApplication.class, args);
    }
}
