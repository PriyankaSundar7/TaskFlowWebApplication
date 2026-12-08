package com.org.ticketmanagementapplication.service;

import com.org.ticketmanagementapplication.DTO.CommentRequest;
import com.org.ticketmanagementapplication.DTO.CommentResponse;
import com.org.ticketmanagementapplication.entity.Comment;
import com.org.ticketmanagementapplication.entity.Role;
import com.org.ticketmanagementapplication.entity.Ticket;
import com.org.ticketmanagementapplication.entity.User;
import com.org.ticketmanagementapplication.repository.CommentRepository;
import com.org.ticketmanagementapplication.repository.TicketRepository;
import com.org.ticketmanagementapplication.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class CommentService {

    private final CommentRepository commentRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public CommentService(CommentRepository commentRepository,
                          TicketRepository ticketRepository,
                          UserRepository userRepository,
                          NotificationService notificationService) {
        this.commentRepository = commentRepository;
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    @Transactional(readOnly = true)
    public List<CommentResponse> getByTicket(Long ticketId) {
        Ticket ticket = findVisibleTicket(ticketId);
        return commentRepository.findByTicketIdOrderByCreatedAtAsc(ticket.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public CommentResponse add(Long ticketId, CommentRequest request) {
        Ticket ticket = findVisibleTicket(ticketId);
        User author = currentUser();

        Comment comment = new Comment();
        comment.setContent(request.content().trim());
        comment.setTicket(ticket);
        comment.setAuthor(author);
        Comment saved = commentRepository.save(comment);

        User assignee = ticket.getAssignee();
        User reporter = ticket.getReporter();
        if (assignee != null && !assignee.getId().equals(author.getId())) {
            notificationService.notify(assignee, "COMMENT_ADDED",
                    author.getName() + " commented on: " + ticket.getTitle(), ticket);
        }
        if (reporter != null && !reporter.getId().equals(author.getId())
                && (assignee == null || !reporter.getId().equals(assignee.getId()))) {
            notificationService.notify(reporter, "COMMENT_ADDED",
                    author.getName() + " commented on: " + ticket.getTitle(), ticket);
        }
        return toResponse(saved);
    }

    private Ticket findVisibleTicket(Long ticketId) {
        Ticket ticket = ticketRepository.findById(ticketId)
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
        var project = ticket.getProject();
        if (project.getOwner() != null && project.getOwner().getId().equals(user.getId())) {
            return true;
        }
        return project.getMembers().stream().anyMatch(m -> m.getId().equals(user.getId()));
    }

    private CommentResponse toResponse(Comment comment) {
        User author = comment.getAuthor();
        return new CommentResponse(
                comment.getId(),
                comment.getContent(),
                comment.getTicket().getId(),
                author != null ? author.getId() : null,
                author != null ? author.getName() : null,
                comment.getCreatedAt());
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
