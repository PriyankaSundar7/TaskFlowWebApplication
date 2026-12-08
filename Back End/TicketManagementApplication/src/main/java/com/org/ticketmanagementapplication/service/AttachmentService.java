package com.org.ticketmanagementapplication.service;

import com.org.ticketmanagementapplication.DTO.AttachmentResponse;
import com.org.ticketmanagementapplication.entity.Attachment;
import com.org.ticketmanagementapplication.entity.Role;
import com.org.ticketmanagementapplication.entity.Ticket;
import com.org.ticketmanagementapplication.entity.User;
import com.org.ticketmanagementapplication.repository.AttachmentRepository;
import com.org.ticketmanagementapplication.repository.TicketRepository;
import com.org.ticketmanagementapplication.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.UUID;

@Service
public class AttachmentService {

    private final AttachmentRepository attachmentRepository;
    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;
    private final Path uploadDir;

    private static final long MAX_FILE_SIZE = 10L * 1024 * 1024; // 10 MB

    public AttachmentService(AttachmentRepository attachmentRepository,
                             TicketRepository ticketRepository,
                             UserRepository userRepository,
                             @Value("${app.upload.dir:uploads}") String uploadDir) {
        this.attachmentRepository = attachmentRepository;
        this.ticketRepository = ticketRepository;
        this.userRepository = userRepository;
        this.uploadDir = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    @Transactional(readOnly = true)
    public List<AttachmentResponse> getByTicket(Long ticketId) {
        Ticket ticket = findVisibleTicket(ticketId);
        return attachmentRepository.findByTicketIdOrderByCreatedAtDesc(ticket.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public AttachmentResponse upload(Long ticketId, MultipartFile file) {
        Ticket ticket = findVisibleTicket(ticketId);
        User uploader = currentUser();

        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File is empty");
        }
        if (file.getSize() > MAX_FILE_SIZE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "File exceeds 10 MB limit");
        }

        String originalName = Paths.get(file.getOriginalFilename() != null ? file.getOriginalFilename() : "file")
                .getFileName().toString();
        String storedName = UUID.randomUUID() + "_" + originalName;
        Path target = uploadDir.resolve(storedName);

        try {
            Files.createDirectories(uploadDir);
            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store file");
        }

        Attachment attachment = new Attachment();
        attachment.setFileName(originalName);
        attachment.setStoredPath(target.toString());
        attachment.setContentType(file.getContentType());
        attachment.setSize(file.getSize());
        attachment.setTicket(ticket);
        attachment.setUploader(uploader);
        return toResponse(attachmentRepository.save(attachment));
    }

    @Transactional(readOnly = true)
    public Resource download(Long attachmentId) {
        Attachment attachment = attachmentRepository.findById(attachmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Attachment not found"));
        Path path = Paths.get(attachment.getStoredPath());
        if (!Files.exists(path)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "File not found on disk");
        }
        return new FileSystemResource(path);
    }

    @Transactional
    public void delete(Long attachmentId) {
        Attachment attachment = attachmentRepository.findById(attachmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Attachment not found"));
        User current = currentUser();
        boolean privileged = current.getRole() == Role.ADMIN || current.getRole() == Role.MANAGER;
        boolean isUploader = attachment.getUploader() != null
                && attachment.getUploader().getId().equals(current.getId());
        if (!privileged && !isUploader) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You do not have permission to delete this attachment");
        }
        try {
            Files.deleteIfExists(Paths.get(attachment.getStoredPath()));
        } catch (IOException ignored) {
            // metadata is removed anyway; orphaned file is acceptable for POC
        }
        attachmentRepository.delete(attachment);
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

    private AttachmentResponse toResponse(Attachment attachment) {
        User uploader = attachment.getUploader();
        return new AttachmentResponse(
                attachment.getId(),
                attachment.getFileName(),
                attachment.getContentType(),
                attachment.getSize(),
                attachment.getTicket().getId(),
                uploader != null ? uploader.getId() : null,
                uploader != null ? uploader.getName() : null,
                attachment.getCreatedAt());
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
