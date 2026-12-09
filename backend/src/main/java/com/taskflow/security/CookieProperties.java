package com.taskflow.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.cookie")
public record CookieProperties(
        String name,
        boolean secure,
        String sameSite
) {
}
