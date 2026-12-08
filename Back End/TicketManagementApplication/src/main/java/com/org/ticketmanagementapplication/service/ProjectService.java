package com.org.ticketmanagementapplication.service;

import com.org.ticketmanagementapplication.DTO.AddMemberRequest;
import com.org.ticketmanagementapplication.DTO.ProjectMemberDto;
import com.org.ticketmanagementapplication.DTO.ProjectRequest;
import com.org.ticketmanagementapplication.DTO.ProjectResponse;
import com.org.ticketmanagementapplication.entity.Project;
import com.org.ticketmanagementapplication.entity.ProjectStatus;
import com.org.ticketmanagementapplication.entity.Role;
import com.org.ticketmanagementapplication.entity.User;
import com.org.ticketmanagementapplication.repository.ProjectRepository;
import com.org.ticketmanagementapplication.repository.UserRepository;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class ProjectService {

    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;

    private static final Set<String> SORTABLE_FIELDS = Set.of("id", "name", "status", "createdAt", "updatedAt");
    private static final int MAX_PAGE_SIZE = 100;

    public ProjectService(ProjectRepository projectRepository, UserRepository userRepository) {
        this.projectRepository = projectRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public Page<ProjectResponse> getAll(String search, ProjectStatus status, int page, int size, String sort, String direction) {
        User current = currentUser();
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        Pageable pageable = PageRequest.of(Math.max(page, 0), safeSize, buildSort(sort, direction));

        Specification<Project> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (search != null && !search.isBlank()) {
                String like = "%" + search.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), like),
                        cb.like(cb.lower(root.get("description")), like)));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (current.getRole() == Role.USER) {
                predicates.add(visibleToUserPredicate(root, query, cb, current));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return projectRepository.findAll(spec, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public ProjectResponse getById(Long id) {
        return toResponse(findVisibleProject(id));
    }

    @Transactional
    public ProjectResponse create(ProjectRequest request) {
        User owner = currentUser();
        Project project = new Project();
        project.setName(request.name().trim());
        project.setDescription(request.description());
        project.setStatus(request.status() != null ? request.status() : ProjectStatus.ACTIVE);
        project.setOwner(owner);
        applyMembers(project, request.memberIds());
        return toResponse(projectRepository.save(project));
    }

    @Transactional
    public ProjectResponse update(Long id, ProjectRequest request) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
        checkWriteAccess(project);

        project.setName(request.name().trim());
        project.setDescription(request.description());
        if (request.status() != null) {
            project.setStatus(request.status());
        }
        if (request.memberIds() != null) {
            project.getMembers().clear();
            applyMembers(project, request.memberIds());
        }
        return toResponse(projectRepository.save(project));
    }

    @Transactional
    public void delete(Long id) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
        checkWriteAccess(project);
        projectRepository.delete(project);
    }

    @Transactional(readOnly = true)
    public List<ProjectMemberDto> getMembers(Long id) {
        Project project = findVisibleProject(id);
        return project.getMembers().stream()
                .sorted(Comparator.comparing(User::getName, Comparator.nullsLast(String::compareToIgnoreCase)))
                .map(u -> new ProjectMemberDto(u.getId(), u.getName(), u.getEmail(), u.getRole()))
                .toList();
    }

    @Transactional
    public ProjectMemberDto addMember(Long projectId, Long userId) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
        checkWriteAccess(project);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        project.getMembers().add(user);
        projectRepository.save(project);
        return new ProjectMemberDto(user.getId(), user.getName(), user.getEmail(), user.getRole());
    }

    @Transactional
    public void removeMember(Long projectId, Long userId) {
        Project project = projectRepository.findById(projectId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
        checkWriteAccess(project);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        project.getMembers().remove(user);
        projectRepository.save(project);
    }

    // ---------- helpers ----------

    private Project findVisibleProject(Long id) {
        Project project = projectRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found"));
        User current = currentUser();
        if (current.getRole() == Role.USER && !isOwnerOrMember(project, current)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Project not found");
        }
        return project;
    }

    private Predicate visibleToUserPredicate(Root<Project> root,
                                             jakarta.persistence.criteria.CriteriaQuery<?> query,
                                             jakarta.persistence.criteria.CriteriaBuilder cb,
                                             User user) {
        Subquery<Long> memberProjectIds = query.subquery(Long.class);
        Root<Project> subRoot = memberProjectIds.from(Project.class);
        memberProjectIds.select(subRoot.get("id"))
                .where(cb.equal(subRoot.join("members").get("id"), user.getId()));

        return cb.or(
                cb.equal(root.get("owner").get("id"), user.getId()),
                root.get("id").in(memberProjectIds));
    }

    private void checkWriteAccess(Project project) {
        User current = currentUser();
        boolean privileged = current.getRole() == Role.ADMIN || current.getRole() == Role.MANAGER;
        if (!privileged && !isOwnerOrMember(project, current)) {
            throw new AccessDeniedException("You do not have permission to modify this project");
        }
    }

    private boolean isOwnerOrMember(Project project, User user) {
        if (project.getOwner() != null && project.getOwner().getId().equals(user.getId())) {
            return true;
        }
        return project.getMembers().stream().anyMatch(m -> m.getId().equals(user.getId()));
    }

    private void applyMembers(Project project, List<Long> memberIds) {
        if (memberIds == null || memberIds.isEmpty()) {
            return;
        }
        Set<User> resolved = new HashSet<>();
        for (Long memberId : memberIds) {
            User member = userRepository.findById(memberId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Member not found: " + memberId));
            resolved.add(member);
        }
        project.getMembers().addAll(resolved);
    }

    private ProjectResponse toResponse(Project project) {
        User owner = project.getOwner();
        return new ProjectResponse(
                project.getId(),
                project.getName(),
                project.getDescription(),
                project.getStatus(),
                owner != null ? owner.getId() : null,
                owner != null ? owner.getName() : null,
                project.getMembers().size(),
                project.getCreatedAt(),
                project.getUpdatedAt());
    }

    private Sort buildSort(String sort, String direction) {
        String field = (sort == null || sort.isBlank() || !SORTABLE_FIELDS.contains(sort)) ? "createdAt" : sort;
        Sort.Direction dir = "desc".equalsIgnoreCase(direction) ? Sort.Direction.DESC : Sort.Direction.ASC;
        return Sort.by(dir, field);
    }

    private User currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not authenticated");
        }
        return userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }
}
