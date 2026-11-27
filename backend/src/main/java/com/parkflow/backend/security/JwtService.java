package com.parkflow.backend.security;

import com.parkflow.backend.model.Usuario;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;

@Service
public class JwtService {

    private final JwtEncoder jwtEncoder;
    private final Duration expiracion;
    private final String issuer;

    public JwtService(JwtEncoder jwtEncoder,
                      @Value("${parkflow.jwt.expiration-minutes}") long expiracionMinutos,
                      @Value("${parkflow.jwt.issuer}") String issuer) {
        this.jwtEncoder = jwtEncoder;
        this.expiracion = Duration.ofMinutes(expiracionMinutos);
        this.issuer = issuer;
    }

    public String generarToken(Usuario usuario) {
        Instant ahora = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(issuer)
                .subject(usuario.getUsername())
                .issuedAt(ahora)
                .expiresAt(ahora.plus(expiracion))
                .claim("uid", usuario.getId())
                .claim("rol", usuario.getRol().name())
                .build();
        return jwtEncoder.encode(JwtEncoderParameters.from(claims)).getTokenValue();
    }
}
