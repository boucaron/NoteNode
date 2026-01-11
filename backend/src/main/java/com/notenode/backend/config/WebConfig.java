package com.notenode.backend.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.config.annotation.CorsRegistry;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Configuration
public class WebConfig implements WebMvcConfigurer {

    private static final Logger LOGGER = LoggerFactory.getLogger(WebConfig.class);


    @Override
    public void addCorsMappings(CorsRegistry registry) {

        LOGGER.info("WebConfig registering Cors Mapping");

        registry.addMapping("/**")
                .allowedOrigins("http://localhost:5173","http://192.168.178.32:5173","http://192.168.178.32:8080") // Frontend origin
                .allowedMethods("GET", "POST", "PUT", "DELETE", "PATCH")
                .allowedHeaders("*")
                .allowCredentials(true);
    }
}
