package com.org.ticketmanagementapplication.controller;

import com.org.ticketmanagementapplication.DTO.UserDto;
import com.org.ticketmanagementapplication.entity.User;
import com.org.ticketmanagementapplication.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserRepository userRepository;

    public UserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping
    public Page<UserDto> list(
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        Pageable pageable = PageRequest.of(Math.max(page, 0), safeSize, Sort.by("name"));

        Specification<User> spec = (root, query, cb) -> {
            if (search == null || search.isBlank()) {
                return cb.conjunction();
            }
            String like = "%" + search.trim().toLowerCase() + "%";
            return cb.or(
                    cb.like(cb.lower(root.get("name")), like),
                    cb.like(cb.lower(root.get("email")), like));
        };

        return userRepository.findAll(spec, pageable)
                .map(u -> new UserDto(u.getId(), u.getName(), u.getRole()));
    }

    @GetMapping("/check-email")
    public List<UserDto> checkEmail(@RequestParam String email) {
        return userRepository.findByEmail(email)
                .map(u -> List.of(new UserDto(u.getId(), u.getName(), u.getRole())))
                .orElse(List.of());
    }
}
