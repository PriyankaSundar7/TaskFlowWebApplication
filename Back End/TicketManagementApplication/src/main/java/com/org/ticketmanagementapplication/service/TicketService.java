package com.org.ticketmanagementapplication.service;

import com.org.ticketmanagementapplication.DTO.TicketRequest;
import com.org.ticketmanagementapplication.DTO.TicketResponse;
import com.org.ticketmanagementapplication.entity.Project;
import com.org.ticketmanagementapplication.entity.Role;
import com.org.ticketmanagementapplication.entity.Ticket;
import com.org.ticketmanagementapplication.entity.TicketPriority;
import com.org.ticketmanagementapplication.entity.TicketStatus;
import com.org.ticketmanagementapplication.entity.User;
import com.org.ticketmanagementapplication.repository.ProjectRepository;
import com.org.ticketmanagementapplication.repository.TicketRepository;
import com.org.ticketmanagementapplication.repository.UserRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
public class TicketService {

    private final TicketRepository ticketRepository;
    private final ProjectRepository projectRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    private static final Set<String> SORTABLE_FIELDS = Set.of("id", "title", "status", "priority", "createdAt", "updatedAt");
    private static final int MAX_PAGE_SIZE = 100;

    public TicketService(TicketRepository ticketRepository,
                         ProjectRepository projectRepository,
                         UserRepository userRepository,
                         NotificationService notificationService) {
        this.ticketRepository = ticketRepository;
        this.projectRepository = projectRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public Page<TicketResponse> getAll(Long projectId, TicketStatus status, TicketPriority priority,
                                       Long assigneeId, String search, int page, int size,
                                       String sort, String direction) {
        User current = currentUser();
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        Pageable pageable = PageRequest.of(Math.max(page, 0), safeSize, buildSort(sort, direction));

        Specification<Ticket> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (projectId != null) {
                predicates.add(cb.equal(root.get("project").get("id"), projectId));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (priority != null) {
                predicates.add(cb.equal(root.get("priority"), priority));
            }
            if (assigneeId != null) {
                predicates.add(cb.equal(root.get("assignee").get("id"), assigneeId));
            }
            if (search != null && !search.isBlank()) {
                String like = "%" + search.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), like),
                        cb.like(cb.lower(root.get("description")), like)));
            }
            if (current.getRole() == Role.USER) {
                predicates.add(cb.or(
                        cb.equal(root.get("assignee").get("id"), current.getId()),
                        cb.equal(root.get("reporter").get("id"), current.getId()),
                        cb.equal(root.get("project").get("owner").get("id"), current.getId()),
                        root.get("project").get("members").in(current)));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return ticketRepository.findAll(spec, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public TicketResponse getById(Long id) {
        return toResponse(findVisibleTicket(id));
    }

    @Transactional
    public TicketResponse create(TicketRequest request) {
        User reporter = currentUser();
        Project project = projectRepository.findById(request.projectId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Project not found: " + request.projectId()));

        Ticket ticket = new Ticket();
        ticket.setTitle(request.title().trim());
        ticket.setDescription(request.description());
        ticket.setStatus(request.status() != null ? request.status() : TicketStatus.OPEN);
        ticket.setPriority(request.priority());
        ticket.setProject(project);
        ticket.setReporter(reporter);
        ticket.setAssignee(resolveAssignee(request.assigneeId()));
        ticket.setChecklistItems(sanitizeChecklist(request.checklistItems()));
        Ticket saved = ticketRepository.save(ticket);
        User assignee = saved.getAssignee();
        if (assignee != null && !assignee.getId().equals(reporter.getId())) {
            notificationService.notify(assignee, "TICKET_ASSIGNED",
                    "You were assigned ticket: " + saved.getTitle(), saved);
        }
        return toResponse(saved);
    }

    @Transactional
    public TicketResponse update(Long id, TicketRequest request) {
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ticket not found"));
        checkWriteAccess(ticket);

        Project project = projectRepository.findById(request.projectId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Project not found: " + request.projectId()));

        ticket.setTitle(request.title().trim());
        ticket.setDescription(request.description());
        if (request.status() != null) {
            ticket.setStatus(request.status());
        }
        ticket.setPriority(request.priority());
        ticket.setProject(project);
        ticket.setAssignee(resolveAssignee(request.assigneeId()));
        if (request.checklistItems() != null) {
            ticket.getChecklistItems().clear();
            ticket.getChecklistItems().addAll(sanitizeChecklist(request.checklistItems()));
        }
        User oldAssignee = ticket.getAssignee();
        Ticket saved = ticketRepository.save(ticket);
        User newAssignee = saved.getAssignee();
        if (newAssignee != null && (oldAssignee == null || !newAssignee.getId().equals(oldAssignee.getId()))) {
            notificationService.notify(newAssignee, "TICKET_ASSIGNED",
                    "You were assigned ticket: " + saved.getTitle(), saved);
        }
        return toResponse(saved);
    }

    @Transactional
    public TicketResponse updateStatus(Long id, TicketStatus newStatus) {
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ticket not found"));
        checkWriteAccess(ticket);

        if (ticket.getStatus() == TicketStatus.CLOSED && newStatus != TicketStatus.CLOSED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot reopen a closed ticket");
        }
        TicketStatus oldStatus = ticket.getStatus();
        ticket.setStatus(newStatus);
        Ticket saved = ticketRepository.save(ticket);
        if (newStatus != oldStatus) {
            User assignee = saved.getAssignee();
            User reporter = saved.getReporter();
            String msg = "Ticket \"" + saved.getTitle() + "\" moved from " + oldStatus + " to " + newStatus;
            if (assignee != null) {
                notificationService.notify(assignee, "STATUS_CHANGED", msg, saved);
            }
            if (reporter != null && (assignee == null || !reporter.getId().equals(assignee.getId()))) {
                notificationService.notify(reporter, "STATUS_CHANGED", msg, saved);
            }
        }
        return toResponse(saved);
    }

    // ---------- helpers ----------

    private Ticket findVisibleTicket(Long id) {
        Ticket ticket = ticketRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Ticket not found"));
        User current = currentUser();
        if (current.getRole() == Role.USER && !isVisibleToUser(ticket, current)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Ticket not found");
        }
        return ticket;
    }

    private boolean isVisibleToUser(Ticket ticket, User user) {
        if (ticket.getAssignee() != null && ticket.getAssignee().getId().equals(user.getId())) {
            return true;
        }
        if (ticket.getReporter() != null && ticket.getReporter().getId().equals(user.getId())) {
            return true;
        }
        Project project = ticket.getProject();
        if (project.getOwner() != null && project.getOwner().getId().equals(user.getId())) {
            return true;
        }
        return project.getMembers().stream().anyMatch(m -> m.getId().equals(user.getId()));
    }

    private void checkWriteAccess(Ticket ticket) {
        User current = currentUser();
        boolean privileged = current.getRole() == Role.ADMIN || current.getRole() == Role.MANAGER;
        if (!privileged && !isVisibleToUser(ticket, current)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to modify this ticket");
        }
    }

    private List<String> sanitizeChecklist(List<String> items) {
        if (items == null) {
            return new ArrayList<>();
        }
        return items.stream()
                .filter(s -> s != null && !s.isBlank())
                .map(String::trim)
                .toList();
    }

    private User resolveAssignee(Long assigneeId) {
        if (assigneeId == null) {
            return null;
        }
        return userRepository.findById(assigneeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Assignee not found: " + assigneeId));
    }

    private TicketResponse toResponse(Ticket ticket) {
        Project project = ticket.getProject();
        User assignee = ticket.getAssignee();
        User reporter = ticket.getReporter();
        return new TicketResponse(
                ticket.getId(),
                ticket.getTitle(),
                ticket.getDescription(),
                ticket.getStatus(),
                ticket.getPriority(),
                project != null ? project.getId() : null,
                project != null ? project.getName() : null,
                assignee != null ? assignee.getId() : null,
                assignee != null ? assignee.getName() : null,
                reporter != null ? reporter.getId() : null,
                reporter != null ? reporter.getName() : null,
                ticket.getCreatedAt(),
                ticket.getUpdatedAt(),
                List.copyOf(ticket.getChecklistItems()));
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
