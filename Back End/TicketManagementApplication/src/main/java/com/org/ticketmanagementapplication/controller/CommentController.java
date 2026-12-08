package com.org.ticketmanagementapplication.controller;

import com.org.ticketmanagementapplication.DTO.CommentRequest;
import com.org.ticketmanagementapplication.DTO.CommentResponse;
import com.org.ticketmanagementapplication.service.CommentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tickets/{ticketId}/comments")
public class CommentController {

    private final CommentService commentService;

    public CommentController(CommentService commentService) {
        this.commentService = commentService;
    }

    @GetMapping
    public List<CommentResponse> list(@PathVariable Long ticketId) {
        return commentService.getByTicket(ticketId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CommentResponse add(@PathVariable Long ticketId, @Valid @RequestBody CommentRequest request) {
        return commentService.add(ticketId, request);
    }
}
