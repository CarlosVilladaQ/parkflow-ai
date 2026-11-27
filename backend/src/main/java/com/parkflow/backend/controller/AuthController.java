package com.parkflow.backend.controller;

import com.parkflow.backend.dto.AuthResponse;
import com.parkflow.backend.dto.LoginRequest;
import com.parkflow.backend.dto.SetupAdminRequest;
import com.parkflow.backend.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok(authService.login(request));
    }

    @PostMapping("/setup-admin")
    public ResponseEntity<AuthResponse> setupAdmin(@Valid @RequestBody SetupAdminRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.setupAdmin(request));
    }
}
