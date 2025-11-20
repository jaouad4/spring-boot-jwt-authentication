package ma.jaouad.jwt.controller;

import ma.jaouad.jwt.model.AuthRequest;
import ma.jaouad.jwt.model.AuthResponse;
import ma.jaouad.jwt.service.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class AuthController {
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;

    public AuthController(AuthenticationManager authenticationManager,
                          JwtService jwtService,
                          UserDetailsService uds) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.userDetailsService = uds;
    }

    @GetMapping("/")
    public Map<String, String> home() {
        return Map.of(
                "message", "🚀 API JWT Spring Boot",
                "status", "running",
                "version", "1.0.0",
                "endpoints", "/api/auth/login, /api/hello, /api/user/profile"
        );
    }

    @PostMapping("/auth/login")
    public ResponseEntity<?> login(@RequestBody AuthRequest req) {
        try {
            var auth = new UsernamePasswordAuthenticationToken(req.username(), req.password());
            authenticationManager.authenticate(auth);
            UserDetails user = userDetailsService.loadUserByUsername(req.username());
            String token = jwtService.generateToken(user.getUsername(),
                    Map.of("roles", user.getAuthorities()));
            return ResponseEntity.ok(new AuthResponse(token));
        } catch (AuthenticationException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Invalid credentials"));
        }
    }

    @GetMapping("/hello")
    public Map<String, String> hello() {
        return Map.of("message", "Bonjour, endpoint protégé OK");
    }

    @GetMapping("/user/profile")
    public Map<String, Object> profile(Authentication auth) {
        return Map.of(
                "username", auth.getName(),
                "authorities", auth.getAuthorities()
        );
    }
}
