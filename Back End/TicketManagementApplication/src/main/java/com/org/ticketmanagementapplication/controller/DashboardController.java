package com.org.ticketmanagementapplication.controller;

import com.org.ticketmanagementapplication.entity.TicketPriority;
import com.org.ticketmanagementapplication.entity.TicketStatus;
import com.org.ticketmanagementapplication.repository.TicketRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.EnumMap;
import java.util.Map;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final TicketRepository ticketRepository;

    public DashboardController(TicketRepository ticketRepository) {
        this.ticketRepository = ticketRepository;
    }

    @GetMapping("/stats")
    public Map<String, Object> stats() {
        Map<TicketStatus, Long> byStatus = new EnumMap<>(TicketStatus.class);
        for (TicketStatus s : TicketStatus.values()) {
            byStatus.put(s, ticketRepository.countByStatus(s));
        }
        Map<TicketPriority, Long> byPriority = new EnumMap<>(TicketPriority.class);
        for (TicketPriority p : TicketPriority.values()) {
            byPriority.put(p, ticketRepository.countByPriority(p));
        }
        return Map.of(
                "total", ticketRepository.count(),
                "byStatus", byStatus,
                "byPriority", byPriority);
    }
}
