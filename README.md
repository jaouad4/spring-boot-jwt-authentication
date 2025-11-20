# Salah-Eddine JAOUAD

---

# Authentification avec JWT

## Table des matières

1. [Introduction](#1-introduction)
2. [Architecture du Projet](#2-architecture-du-projet)
3. [Backend Spring Boot](#3-backend-spring-boot)
   - [Configuration Maven](#31-configuration-maven)
   - [Modèles de données (DTOs)](#32-modèles-de-données-dtos)
   - [Service JWT](#33-service-jwt)
   - [Service UserDetails](#34-service-userdetails)
   - [Filtre JWT](#35-filtre-jwt)
   - [Configuration de sécurité](#36-configuration-de-sécurité)
   - [Contrôleur REST](#37-contrôleur-rest)
   - [Configuration de l'application](#38-configuration-de-lapplication)
4. [Frontend React](#4-frontend-react)
5. [Tests et Démonstration](#5-tests-et-démonstration)
6. [Conclusion](#6-conclusion)

---

## 1. Introduction

Ce TP présente l'implémentation d'un système d'authentification basé sur **JSON Web Token (JWT)** dans une application Spring Boot 3.x avec une interface utilisateur React pour les tests. 

### Objectifs du TP

- Comprendre le fonctionnement de l'authentification JWT
- Implémenter un système d'authentification sécurisé avec Spring Security
- Gérer les tokens JWT (génération, validation, expiration)
- Créer une interface React pour tester l'authentification
- Sécuriser les endpoints REST avec des filtres personnalisés

### Technologies utilisées

**Backend :**
- Spring Boot 3.5.7
- Spring Security 6.x
- JWT (JJWT 0.11.5)
- Java 21

**Frontend :**
- React 18
- Axios
- JavaScript ES6+

---

## 2. Architecture du Projet

Le projet suit une architecture multicouche classique :

```
jwt/                                    # Dossier racine du projet
├── src/main/java/ma/jaouad/jwt/        # Code source backend
│   ├── config/
│   │   └── SecurityConfig.java         # Configuration Spring Security
│   ├── controller/
│   │   └── AuthController.java         # Endpoints REST
│   ├── filter/
│   │   └── JwtAuthFilter.java          # Filtre d'authentification JWT
│   ├── model/
│   │   ├── AuthRequest.java            # DTO pour la requête de login
│   │   └── AuthResponse.java           # DTO pour la réponse (token)
│   ├── service/
│   │   ├── JwtService.java             # Génération et validation des tokens
│   │   └── MyUserDetailsService.java   # Gestion des utilisateurs
│   └── JwtApplication.java             # Point d'entrée
├── src/main/resources/
│   └── application.properties          # Configuration de l'application
├── jwt-test-app/                       # Application React (frontend)
│   ├── src/
│   │   ├── components/
│   │   │   ├── Login.jsx               # Composant de connexion
│   │   │   └── Dashboard.jsx           # Tableau de bord (protégé)
│   │   ├── services/
│   │   │   └── api.js                  # Service API avec Axios
│   │   ├── App.js                      # Composant principal
│   │   └── index.js                    # Point d'entrée React
│   ├── public/
│   │   └── index.html                  # Template HTML
│   └── package.json                    # Dépendances npm
├── pom.xml                             # Configuration Maven
├── mvnw.cmd                            # Maven Wrapper
└── README.md                           # Documentation
```

![Arborescence du projet 3](assets/3.png)

![Arborescence du projet 1](assets/1.png)

![Arborescence du projet 2](assets/2.png)

---

## 3. Backend Spring Boot

### 3.1 Configuration Maven

Dans le fichier `pom.xml`, nous avons ajouté les dépendances JWT nécessaires :

```xml
<!-- JWT (jjwt) -->
<dependency>
    <groupId>io.jsonwebtoken</groupId>
    <artifactId>jjwt-api</artifactId>
    <version>0.11.5</version>
</dependency>
<dependency>
    <groupId>io.jsonwebtoken</groupId>
    <artifactId>jjwt-impl</artifactId>
    <version>0.11.5</version>
    <scope>runtime</scope>
</dependency>
<dependency>
    <groupId>io.jsonwebtoken</groupId>
    <artifactId>jjwt-jackson</artifactId>
    <version>0.11.5</version>
    <scope>runtime</scope>
</dependency>
```

- **jjwt-api** : Interface publique de la bibliothèque JWT
- **jjwt-impl** : Implémentation concrète (runtime uniquement)
- **jjwt-jackson** : Intégration avec Jackson pour la sérialisation JSON

---

### 3.2 Modèles de données (DTOs)

#### AuthRequest.java

```java
package ma.jaouad.jwt.model;

public record AuthRequest(String username, String password) {
}
```

#### AuthResponse.java

```java
package ma.jaouad.jwt.model;

public record AuthResponse(String token) {
}
```

- Utilisation des **records Java 21+** pour des DTOs immuables et concis
- `AuthRequest` : Encapsule les identifiants de connexion
- `AuthResponse` : Retourne le token JWT au client après authentification

Les records génèrent automatiquement :
- Constructeur canonique
- Getters
- `equals()`, `hashCode()`, `toString()`

---

### 3.3 Service JWT

Le `JwtService` est le cœur du système d'authentification. Il gère la génération et la validation des tokens.

```java
@Service
public class JwtService {
    private final Key key;
    private final long expirationMs;
    
    public JwtService(
        @Value("${app.jwt.secret}") String secret,
        @Value("${app.jwt.expiration-ms}") long expirationMs
    ) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes());
        this.expirationMs = expirationMs;
    }
    
    public String generateToken(String username, Map<String, Object> claims) {
        Date now = new Date();
        Date exp = new Date(now.getTime() + expirationMs);
        return Jwts.builder()
            .setClaims(claims)
            .setSubject(username)
            .setIssuedAt(now)
            .setExpiration(exp)
            .signWith(key, SignatureAlgorithm.HS256)
            .compact();
    }
    
    public String extractUsername(String token) {
        return parse(token).getBody().getSubject();
    }
    
    public boolean isTokenValid(String token, String username) {
        try {
            return extractUsername(token).equals(username) && !isExpired(token);
        } catch (JwtException e) {
            return false;
        }
    }
    
    private boolean isExpired(String token) {
        return parse(token).getBody().getExpiration().before(new Date());
    }
    
    private Jws<Claims> parse(String token) {
        return Jwts.parserBuilder().setSigningKey(key).build().parseClaimsJws(token);
    }
}
```

1. **Injection de configuration** :
   - `@Value` injecte les valeurs depuis `application.properties`
   - Le secret est converti en clé HMAC-SHA256 avec `Keys.hmacShaKeyFor()`

2. **Méthode `generateToken()`** :
   - **Claims** : Données personnalisées (ex: rôles de l'utilisateur)
   - **Subject** : Nom d'utilisateur (principal)
   - **IssuedAt** : Date de création du token
   - **Expiration** : Date d'expiration (1 heure par défaut)
   - **SignWith** : Signature avec algorithme HS256

3. **Méthode `extractUsername()`** :
   - Parse le token et extrait le "subject" (username)

4. **Méthode `isTokenValid()`** :
   - Vérifie que le username correspond
   - Vérifie que le token n'est pas expiré
   - Capture les exceptions JWT pour retourner `false` en cas d'erreur

5. **Sécurité** :
   - Utilisation de `JwtException` pour capturer toutes les erreurs de validation
   - Le secret doit faire minimum 256 bits (32 caractères)

---

### 3.4 Service UserDetails

`MyUserDetailsService` implémente l'interface `UserDetailsService` de Spring Security pour gérer l'authentification des utilisateurs.

```java
@Service
public class MyUserDetailsService implements UserDetailsService {
    private final InMemoryUserDetailsManager delegate;
    
    public MyUserDetailsService() {
        UserDetails user = User.withUsername("user")
            .password("{noop}password")
            .roles("USER")
            .build();
        UserDetails admin = User.withUsername("admin")
            .password("{noop}admin123")
            .roles("ADMIN")
            .build();
        this.delegate = new InMemoryUserDetailsManager(user, admin);
    }
    
    @Override
    public UserDetails loadUserByUsername(String username) throws UsernameNotFoundException {
        return delegate.loadUserByUsername(username);
    }
}
```

- **InMemoryUserDetailsManager** : Stocke les utilisateurs en mémoire (pour le développement)
- **{noop}** : Préfixe indiquant "no operation" (pas d'encodage du mot de passe)
- Deux comptes de test créés :
  - `user` / `password` avec rôle **USER**
  - `admin` / `admin123` avec rôle **ADMIN**

**En production** : Il faut utiliser une base de données et encoder les mots de passe avec `BCryptPasswordEncoder`

---

### 3.5 Filtre JWT

Le `JwtAuthFilter` intercepte toutes les requêtes HTTP et valide le token JWT s'il est présent.

```java
@Component
public class JwtAuthFilter extends OncePerRequestFilter {
    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;
    
    public JwtAuthFilter(JwtService jwtService, UserDetailsService userDetailsService) {
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
    }
    
    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                   HttpServletResponse response,
                                   FilterChain chain) throws ServletException, IOException {
        final String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            chain.doFilter(request, response);
            return;
        }
        
        final String token = authHeader.substring(7);
        String username = null;
        try {
            username = jwtService.extractUsername(token);
        } catch (Exception e) {
            chain.doFilter(request, response);
            return;
        }
        
        if (username != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            UserDetails user = userDetailsService.loadUserByUsername(username);
            if (jwtService.isTokenValid(token, user.getUsername())) {
                var authToken = new UsernamePasswordAuthenticationToken(
                    user, null, user.getAuthorities()
                );
                authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                SecurityContextHolder.getContext().setAuthentication(authToken);
            }
        }
        chain.doFilter(request, response);
    }
}
```

1. **Extraction du header** :
   - Récupère le header `Authorization`
   - Vérifie la présence du préfixe "Bearer "
   - Si absent → laisse passer la requête (sera bloquée par Spring Security si endpoint protégé)

2. **Extraction du token** :
   - Retire les 7 premiers caractères ("Bearer ")
   - Extrait le username depuis le token

3. **Validation et authentification** :
   - Charge l'utilisateur via `UserDetailsService`
   - Valide le token avec `JwtService.isTokenValid()`
   - Si valide → crée un `UsernamePasswordAuthenticationToken`
   - Enregistre l'authentification dans le `SecurityContextHolder`

4. **Propagation** :
   - `chain.doFilter()` continue la chaîne de filtres

#### Sécurité :

- **OncePerRequestFilter** : Garantit une seule exécution par requête
- Gestion des exceptions pour éviter les fuites d'information
- Vérification que l'authentification n'existe pas déjà dans le contexte

---

### 3.6 Configuration de sécurité

`SecurityConfig` configure Spring Security pour utiliser JWT au lieu de sessions.

```java
@Configuration
@EnableWebSecurity
public class SecurityConfig {
    private final JwtAuthFilter jwtAuthFilter;
    
    public SecurityConfig(JwtAuthFilter jwtAuthFilter) {
        this.jwtAuthFilter = jwtAuthFilter;
    }
    
    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .csrf(csrf -> csrf.disable())
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .authorizeHttpRequests(reg -> reg
                .requestMatchers("/api/auth/**").permitAll()
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }
    
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(List.of("http://localhost:3000"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
    
    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration cfg) throws Exception {
        return cfg.getAuthenticationManager();
    }
}
```

1. **CSRF désactivé** :
   - JWT est naturellement protégé contre CSRF
   - Les tokens sont stockés dans localStorage (pas de cookies)

2. **CORS activé** :
   - Autorise les requêtes depuis `http://localhost:3000` (React)
   - Méthodes HTTP autorisées : GET, POST, PUT, DELETE, OPTIONS
   - Permet les credentials (cookies, headers d'autorisation)

3. **Autorisation des endpoints** :
   - `/api/auth/**` : Publique (login)
   - Tous les autres endpoints : Authentification requise

4. **Ordre des filtres** :
   - `JwtAuthFilter` s'exécute **avant** `UsernamePasswordAuthenticationFilter`
   - Prioritaire sur l'authentification par défaut de Spring

5. **AuthenticationManager** :
   - Bean exposé pour utilisation dans le contrôleur
   - Gère l'authentification avec username/password

---

### 3.7 Contrôleur REST

`AuthController` expose les endpoints REST pour l'authentification et les ressources protégées.

```java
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
    
    @PostMapping("/auth/login")
    public AuthResponse login(@RequestBody AuthRequest req) {
        var auth = new UsernamePasswordAuthenticationToken(req.username(), req.password());
        authenticationManager.authenticate(auth);
        UserDetails user = userDetailsService.loadUserByUsername(req.username());
        String token = jwtService.generateToken(user.getUsername(),
                Map.of("roles", user.getAuthorities()));
        return new AuthResponse(token);
    }
    
    @GetMapping("/hello")
    public Map<String, String> hello() {
        return Map.of("message", "Bonjour, endpoint protégé OK ✅");
    }
    
    @GetMapping("/user/profile")
    public Map<String, Object> profile(Authentication auth) {
        return Map.of(
            "username", auth.getName(),
            "authorities", auth.getAuthorities()
        );
    }
}
```

#### Analyse des endpoints :

##### 1. **POST /api/auth/login**
- **Public** (pas d'authentification requise)
- Reçoit `username` et `password`
- Authentifie avec `AuthenticationManager`
- Si succès → génère un token JWT
- Retourne le token au client

##### 2. **GET /api/hello**
- **Protégé** (authentification requise)
- Endpoint de test simple
- Retourne un message de confirmation

##### 3. **GET /api/user/profile**
- **Protégé** (authentification requise)
- Récupère l'objet `Authentication` du contexte Spring Security
- Retourne les informations de l'utilisateur connecté (username, rôles)

#### Sécurité :

- Si l'authentification échoue dans `/login`, Spring lève une `BadCredentialsException` (status 401)
- Les endpoints protégés retournent 403 Forbidden si le token est invalide/absent

---

### 3.8 Configuration de l'application

Fichier `application.properties` :

```properties
spring.application.name=jwt
server.port=8080

# JWT Configuration
app.jwt.secret=ChangeThisSecretToAStrongOne_32chars_min
app.jwt.expiration-ms=3600000

# Logging (optionnel pour debug)
logging.level.ma.jaouad=DEBUG
```

#### Paramètres :

- **server.port** : Port du serveur (8080)
- **app.jwt.secret** : Clé secrète pour signer les tokens (minimum 32 caractères)
- **app.jwt.expiration-ms** : Durée de validité des tokens (3600000 ms = 1 heure)
- **logging.level** : Active les logs DEBUG pour notre package

#### **En production :**
- Externaliser le secret dans des variables d'environnement
- Utiliser Spring Vault ou HashiCorp Vault pour les secrets sensibles
- Utiliser un secret aléatoire et fort (ex: généré avec UUID)

---

## 4. Frontend React

L'application React permet de tester visuellement l'authentification JWT.

### 4.1 Architecture

```
src/
├── components/
│   ├── Login.jsx          # Formulaire de connexion
│   └── Dashboard.jsx      # Interface après connexion
├── services/
│   └── api.js             # Service HTTP avec Axios
├── App.js                 # Routage conditionnel
└── index.js               # Point d'entrée
```

### 4.2 Service API (api.js)

```javascript
import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Intercepteur pour ajouter le token aux requêtes
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('jwt_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const authService = {
  login: async (username, password) => {
    const response = await api.post('/auth/login', { username, password });
    return response.data;
  },
  
  getProtectedMessage: async () => {
    const response = await api.get('/hello');
    return response.data;
  },
  
  getUserProfile: async () => {
    const response = await api.get('/user/profile');
    return response.data;
  }
};
```



- **Instance Axios personnalisée** avec baseURL
- **Intercepteur de requête** : Ajoute automatiquement le header `Authorization: Bearer <token>`
- **localStorage** : Stocke le token JWT côté client
- **authService** : API abstraite pour les opérations d'authentification

---

### 4.3 Composant Login

Le composant `Login.jsx` affiche le formulaire de connexion :

**Fonctionnalités :**
- Champs username et password
- Gestion des erreurs (identifiants incorrects)
- Loading state pendant l'authentification
- Informations sur les comptes de test

![Page de connexion dans le navigateur](assets/10.png)

---

### 4.4 Composant Dashboard

Le composant `Dashboard.jsx` est affiché après connexion réussie :

**Fonctionnalités :**
- Affichage du token JWT (tronqué)
- Bouton pour appeler `/api/hello`
- Bouton pour récupérer le profil utilisateur
- Affichage des réponses du serveur
- Bouton de déconnexion

![Dashboard avec réponse de /api/hello](assets/11.png)

---

### 4.5 Composant App.js

Le composant principal gère le routage conditionnel :

```javascript
function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('jwt_token');
    if (token) {
      setIsAuthenticated(true);
    }
  }, []);

  return (
    <div className="App">
      {isAuthenticated ? (
        <Dashboard onLogout={() => setIsAuthenticated(false)} />
      ) : (
        <Login onLoginSuccess={() => setIsAuthenticated(true)} />
      )}
    </div>
  );
}
```

- Vérifie la présence du token au chargement
- Affiche `Login` ou `Dashboard` selon l'état d'authentification

---

## 5. Tests et Démonstration

### 5.1 Démarrage de l'application

#### Backend Spring Boot

```bash
.\mvnw.cmd clean install
.\mvnw.cmd spring-boot:run
```

Le serveur démarre sur `http://localhost:8080`

![Console Spring Boot avec message de démarrage 1](assets/4.png)

![Console Spring Boot avec message de démarrage 2](assets/5.png)

![Console Spring Boot avec message de démarrage 3](assets/6.png)

---

#### Frontend React

```bash
cd jwt-test-app
npm install
npm start
```

L'application React s'ouvre sur `http://localhost:3000`

![Compilation React réussie dans la console 1](assets/7.png)

![Compilation React réussie dans la console 2](assets/8.png)

![Compilation React réussie dans la console 3](assets/9.png)

![Compilation React réussie dans la console 4](assets/12.png)

---

### 5.2 Scénarios de test

#### Test 1 : Connexion avec utilisateur valide

1. Ouvrir `http://localhost:3000`
2. Entrer : **username:** `user` | **password:** `password`
3. Cliquer sur "Se connecter"

**Résultat attendu :**
- Redirection vers le Dashboard
- Token JWT affiché
- Message "Connexion réussie"

![Connexion réussie avec le dashboard 1](assets/13.png)

![Connexion réussie avec le dashboard 2](assets/11.png)

---

#### Test 2 : Appel endpoint protégé

1. Sur le Dashboard, cliquer sur "Appeler /api/hello"

![Réponse de l'endpoint /api/hello](assets/14.png)

---

#### Test 3 : Récupération du profil

1. Cliquer sur "Voir profil"

![Profil utilisateur affiché](assets/15.png)

---

#### Test 4 : Connexion avec utilisateur admin

1. Se déconnecter
2. Entrer : **username:** `admin` | **password:** `admin123`
3. Voir le profil

![Profil admin avec rôle ADMIN 1](assets/16.png)

![Profil admin avec rôle ADMIN 2](assets/17.png)

---

#### Test 5 : Identifiants incorrects

1. Entrer : **username:** `user` | **password:** `wrongpassword`

![Message d'erreur affiché](assets/19.png)

---

#### Test 6 : Token expiré

1. Se connecter
2. Modifier `app.jwt.expiration-ms=5000` (5 secondes)
3. Attendre 10 secondes
4. Appeler `/api/hello`

![Erreur 403 pour token expiré 1](assets/20.png)

![Erreur 403 pour token expiré 1](assets/21.png)

---

#### Test 7 : Accès sans token

1. Ouvrir Postman
2. Envoyer GET `http://localhost:8080/api/hello` sans header Authorization

![Postman avec erreur 403](assets/22.png)

---

#### Test 8 : Vérification du token JWT

1. Copier le token depuis le Dashboard
2. Coller sur [jwt.io](https://jwt.io)
3. Analyser le contenu

![Token décodé sur jwt.io](assets/23.png)

---

### 5.3 Tests avec Postman

Créer une collection Postman avec ces requêtes :

#### 1. Login
```
POST http://localhost:8080/api/auth/login
Content-Type: application/json

{
  "username": "user",
  "password": "password"
}
```

![Requête Postman Login avec réponse](assets/24.png)

---

#### 2. Hello (avec token)
```
GET http://localhost:8080/api/hello
Authorization: Bearer <token>
```

![Requête Postman Hello protégée](assets/25.png)

---

#### 3. Profile
```
GET http://localhost:8080/api/user/profile
Authorization: Bearer <token>
```

![Requête Postman Profile](assets/26.png)

---

### 5.4 Inspection du localStorage

Dans les DevTools du navigateur (F12) :

1. Aller dans l'onglet **Application** / **Storage** / **Local Storage**
2. Observer la clé `jwt_token` avec sa valeur

![localStorage avec jwt_token dans Chrome DevTools](assets/27.png)

---

### 5.5 Inspection des requêtes réseau

Dans l'onglet **Network** des DevTools :

1. Observer la requête POST `/auth/login`
2. Observer les requêtes GET `/hello` et `/user/profile` avec le header `Authorization`

![Onglet Network montrant les headers Authorization](assets/28.png)

---

## 6. Conclusion

### 6.1 Objectifs atteints

#### **Implémentation complète de l'authentification JWT**
- Génération de tokens sécurisés avec signature HMAC-SHA256
- Validation et expiration des tokens
- Protection des endpoints REST

#### **Intégration avec Spring Security**
- Configuration personnalisée sans sessions
- Filtre JWT custom
- Gestion des utilisateurs et rôles

#### **Interface React fonctionnelle**
- Formulaire de connexion
- Stockage sécurisé du token
- Appels API authentifiés

---

### 6.2 Avantages de JWT

1. **Stateless** : Pas de stockage côté serveur (scalabilité)
2. **Cross-domain** : Fonctionne entre différents domaines
3. **Performant** : Pas de requête DB pour valider le token
4. **Standard** : Format universel (RFC 7519)

---

### 6.3 Points d'attention

#### **Sécurité** :
- Secret JWT à protéger absolument
- HTTPS obligatoire en production
- Rotation régulière des secrets
- Durée de validité courte des tokens

#### **Limitations** :
- Impossible de révoquer un token avant expiration (nécessite une blacklist)
- Taille du token plus importante que les sessions

---

### 6.4 Améliorations possibles

1. **Refresh tokens** :
   - Token d'accès court (15 min)
   - Refresh token long (7 jours)

2. **Blacklist des tokens** :
   - Redis pour stocker les tokens révoqués

3. **Base de données** :
   - Remplacer `InMemoryUserDetailsManager` par JPA

4. **Validation avancée** :
   - Vérification de l'adresse IP
   - Détection des tokens suspects

5. **Logging et monitoring** :
   - Journalisation des tentatives de connexion
   - Alertes sur activités suspectes

---

### 6.5 Ressources

- [JWT.io](https://jwt.io)
- [JJWT Documentation](https://github.com/jwtk/jjwt)
- [Spring Security Documentation](https://docs.spring.io/spring-security/reference/)
- [RFC 7519 - JWT](https://datatracker.ietf.org/doc/html/rfc7519)

---

**Réalisé par :** Salah-Eddine JAOUAD
