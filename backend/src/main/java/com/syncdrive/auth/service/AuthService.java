package com.syncdrive.auth.service;

import com.syncdrive.auth.dto.LoginRequest;
import com.syncdrive.auth.dto.RegisterRequest;
import com.syncdrive.auth.dto.TokenResponse;
import com.syncdrive.auth.entity.User;
import com.syncdrive.auth.repository.UserRepository;
import com.syncdrive.common.exception.SyncDriveException;
import com.syncdrive.common.security.JwtTokenProvider;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;

    @Transactional
    public TokenResponse register(RegisterRequest request) {

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new SyncDriveException(
                    "Email already registered",
                    HttpStatus.CONFLICT
            );
        }

        if (userRepository.existsByUsername(request.getUsername())) {
            throw new SyncDriveException(
                    "Username already taken",
                    HttpStatus.CONFLICT
            );
        }

        User user = User.builder()
                .email(request.getEmail())
                .username(request.getUsername())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .active(true)
                .build();

        user = userRepository.save(user);

        String accessToken = jwtTokenProvider.generateToken(
                user.getId(),
                user.getEmail()
        );

        return TokenResponse.builder()
                .accessToken(accessToken)
                .refreshToken(accessToken)
                .tokenType("Bearer")
                .expiresIn(86400)
                .build();
    }

    @Transactional(readOnly = true)
    public TokenResponse login(LoginRequest request) {

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new SyncDriveException(
                        "Invalid email or password",
                        HttpStatus.UNAUTHORIZED
                ));

        if (!passwordEncoder.matches(
                request.getPassword(),
                user.getPasswordHash()
        )) {
            throw new SyncDriveException(
                    "Invalid email or password",
                    HttpStatus.UNAUTHORIZED
            );
        }

        if (!user.isActive()) {
            throw new SyncDriveException(
                    "Account is disabled",
                    HttpStatus.FORBIDDEN
            );
        }

        String accessToken = jwtTokenProvider.generateToken(
                user.getId(),
                user.getEmail()
        );

        return TokenResponse.builder()
                .accessToken(accessToken)
                .refreshToken(accessToken)
                .tokenType("Bearer")
                .expiresIn(86400)
                .build();
    }
}