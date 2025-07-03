package com.notenode.backend.controller;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class LogController {
    private static final Logger LOGGER = LoggerFactory.getLogger(LogController.class);

    @GetMapping("/log")
    public String log() {
        LOGGER.info("Info level log");
        LOGGER.debug("Debug level log");
        LOGGER.error("Error level log");
        LOGGER.warn("Warn level log");
        return "Logging example!";
    }

}
