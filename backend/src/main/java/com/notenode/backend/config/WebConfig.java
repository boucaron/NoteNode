package com.notenode.backend.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.config.annotation.CorsRegistry;

import org.springframework.beans.factory.annotation.Value;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private static final Logger LOGGER = LoggerFactory.getLogger(WebConfig.class);

    /**
     * Allowed SPA origins, comma separated. Configured through
     * notenode.cors.allowed-origins (see application.yaml / application-dev.yaml).
     */
    @Value("${notenode.cors.allowed-origins:http://localhost:5173}")
    private List<String> allowedOrigins;


    @Override
    public void addCorsMappings(CorsRegistry registry) {

        LOGGER.info("WebConfig registering Cors Mapping for origins: {}", allowedOrigins);

        registry.addMapping("/**")
                .allowedOrigins(allowedOrigins.toArray(new String[0]))
                .allowedMethods("GET", "POST", "PUT", "DELETE", "PATCH")
                .allowedHeaders("*")
                .allowCredentials(true);
    }
}
