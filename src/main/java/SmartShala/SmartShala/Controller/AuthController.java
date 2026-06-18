package SmartShala.SmartShala.Controller;

import SmartShala.SmartShala.Entities.Admin;
import SmartShala.SmartShala.Entities.Student;
import SmartShala.SmartShala.Entities.Teacher;
import SmartShala.SmartShala.Repository.AdminRepo;
import SmartShala.SmartShala.Repository.StudentRepository;
import SmartShala.SmartShala.Repository.TeacherRepository;
import SmartShala.SmartShala.Service.JwtUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/auth")
@CrossOrigin
public class AuthController {

    @Autowired
    StudentRepository studentRepository;

    @Autowired
    TeacherRepository teacherRepository;

    @Autowired
    AdminRepo adminRepo;

    @Autowired
    JwtUtil jwtUtil;

    @Autowired
    PasswordEncoder passwordEncoder;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> request) {
        try {
            String username = request.get("userName");
            if (username == null || username.isEmpty()) {
                username = request.get("email");
            }
            String password = request.get("password");

            if (username == null || username.isEmpty()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("error", "Username cannot be empty"));
            }

            if (password == null || password.isEmpty()) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(Map.of("error", "Password cannot be empty"));
            }

            String role;
            int userId = 0;
            int usernameLen = username.trim().length();
            String storedPassword = null;
            String displayName = username;
            String email = "";

            if (usernameLen == 5) {
                // ADMIN login — username is 5-char string (e.g. "admin")
                role = "ADMIN";
                Admin admin = adminRepo.findByUsername(username.trim()).orElse(null);
                if (admin == null) {
                    return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                            .body(Map.of("error", "Admin not found with username: " + username));
                }
                userId = admin.getId();
                storedPassword = admin.getPassword();
                displayName = admin.getName() != null ? admin.getName() : username;

            } else if (usernameLen == 6) {
                // TEACHER login — 6-digit numeric ID
                role = "TEACHER";
                try {
                    userId = Integer.parseInt(username.trim());
                } catch (NumberFormatException e) {
                    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                            .body(Map.of("error", "Teacher username must be a 6-digit numeric ID"));
                }
                Teacher teacher = teacherRepository.findById(userId).orElse(null);
                if (teacher == null) {
                    return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                            .body(Map.of("error", "Teacher not found with ID: " + userId));
                }
                storedPassword = teacher.getPassword();
                displayName = teacher.getName() != null ? teacher.getName() : username;
                email = teacher.getEmail();

            } else if (usernameLen == 7) {
                // STUDENT login — 7-digit numeric ID
                role = "STUDENT";
                try {
                    userId = Integer.parseInt(username.trim());
                } catch (NumberFormatException e) {
                    return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                            .body(Map.of("error", "Student username must be a 7-digit numeric ID"));
                }
                Student student = studentRepository.findById(userId).orElse(null);
                if (student == null) {
                    return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                            .body(Map.of("error", "Student not found with ID: " + userId));
                }
                storedPassword = student.getPassword();
                displayName = student.getName() != null ? student.getName() : username;
                email = student.getEmail();

            } else {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("error",
                                "Invalid username length. Admin=5 chars, Teacher=6 digits, Student=7 digits"));
            }

            // Password check
            if (storedPassword == null || storedPassword.isEmpty()) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("error", "Account password not set. Please contact administrator."));
            }

            if (!passwordEncoder.matches(password, storedPassword)) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("error", "Incorrect password"));
            }

            // Generate real JWT token
            String jwtToken = jwtUtil.generateToken(username.trim(), role, userId);

            Map<String, Object> response = new HashMap<>();
            response.put("jwtToken", jwtToken);
            response.put("token", jwtToken);
            response.put("type", "Bearer");
            response.put("role", role);
            response.put("userId", userId);
            response.put("userName", username.trim());
            response.put("name", displayName);
            response.put("email", email != null ? email : "");
            response.put("expiresIn", 86400); // 24 hours in seconds

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Login failed", "message", e.getMessage()));
        }
    }
}
