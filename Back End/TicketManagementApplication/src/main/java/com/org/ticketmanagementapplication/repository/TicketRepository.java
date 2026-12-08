package com.org.ticketmanagementapplication.repository;

import com.org.ticketmanagementapplication.entity.Ticket;
import com.org.ticketmanagementapplication.entity.TicketPriority;
import com.org.ticketmanagementapplication.entity.TicketStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

@Repository
public interface TicketRepository extends JpaRepository<Ticket, Long>, JpaSpecificationExecutor<Ticket> {
    long countByStatus(TicketStatus status);
    long countByPriority(TicketPriority priority);
}
