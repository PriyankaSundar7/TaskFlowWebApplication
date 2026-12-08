package com.org.ticketmanagementapplication.service;

import com.org.ticketmanagementapplication.DTO.NotificationResponse;
import com.org.ticketmanagementapplication.entity.Notification;
import com.org.ticketmanagementapplication.entity.Ticket;
import com.org.ticketmanagementapplication.entity.User;
import com.org.ticketmanagementapplication.repository.NotificationRepository;
import com.org.ticketmanagementapplication.repository.UserRepository;
import jakarta.annotation.PreDestroy;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final Map<Long, CopyOnWriteArrayList<SseEmitter>> emitters = new ConcurrentHashMap<>();

    public NotificationService(NotificationRepository notificationRepository,
                               UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<NotificationResponse> getForCurrentUser() {
        User user = currentUser();
        return notificationRepository.findByRecipientIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public long unreadCount() {
        return notificationRepository.countByRecipientIdAndReadFalse(currentUser().getId());
    }

    @Transactional
    public void markRead(Long id) {
        User user = currentUser();
        Notification n = notificationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Notification not found"));
        if (!n.getRecipient().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not your notification");
        }
        n.setRead(true);
        notificationRepository.save(n);
    }

    @Transactional
    public void markAllRead() {
        User user = currentUser();
        notificationRepository.findByRecipientIdOrderByCreatedAtDesc(user.getId())
                .forEach(n -> {
                    if (!n.isRead()) {
                        n.setRead(true);
                        notificationRepository.save(n);
                    }
                });
    }

    public SseEmitter subscribe() {
        User user = currentUser();
        SseEmitter emitter = new SseEmitter(30 * 60 * 1000L); // 30 min
        emitters.computeIfAbsent(user.getId(), k -> new CopyOnWriteArrayList<>()).add(emitter);

        emitter.onCompletion(() -> removeEmitter(user.getId(), emitter));
        emitter.onTimeout(() -> removeEmitter(user.getId(), emitter));
        emitter.onError(e -> removeEmitter(user.getId(), emitter));

        try {
            emitter.send(SseEmitter.event().name("connected").data("ok"));
        } catch (IOException ignored) {
        }
        return emitter;
    }

    @Transactional
    public void notify(User recipient, String type, String message, Ticket ticket) {
        if (recipient == null) {
            return;
        }
        Notification n = new Notification();
        n.setRecipient(recipient);
        n.setType(type);
        n.setMessage(message);
        n.setTicket(ticket);
        Notification saved = notificationRepository.save(n);
        push(saved);
    }

    private void push(Notification n) {
        CopyOnWriteArrayList<SseEmitter> userEmitters = emitters.get(n.getRecipient().getId());
        if (userEmitters == null) {
            return;
        }
        NotificationResponse dto = toResponse(n);
        userEmitters.removeIf(e -> {
            try {
                e.send(SseEmitter.event().name("notification").data(dto));
                return false;
            } catch (Exception ex) {
                return true;
            }
        });
    }

    private void removeEmitter(Long userId, SseEmitter emitter) {
        CopyOnWriteArrayList<SseEmitter> list = emitters.get(userId);
        if (list != null) {
            list.remove(emitter);
            if (list.isEmpty()) {
                emitters.remove(userId);
            }
        }
    }

    private NotificationResponse toResponse(Notification n) {
        Ticket t = n.getTicket();
        return new NotificationResponse(
                n.getId(),
                n.getType(),
                n.getMessage(),
                t != null ? t.getId() : null,
                t != null ? t.getTitle() : null,
                n.isRead(),
                n.getCreatedAt());
    }

    private User currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Not authenticated");
        }
        return userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }

    @PreDestroy
    public void shutdown() {
        emitters.values().forEach(list -> list.forEach(e -> {
            try {
                e.complete();
            } catch (Exception ignored) {
            }
        }));
        emitters.clear();
    }
}
