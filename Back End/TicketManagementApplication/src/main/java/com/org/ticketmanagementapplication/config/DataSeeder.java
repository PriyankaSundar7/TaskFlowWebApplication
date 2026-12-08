package com.org.ticketmanagementapplication.config;

import com.org.ticketmanagementapplication.entity.Comment;
import com.org.ticketmanagementapplication.entity.Notification;
import com.org.ticketmanagementapplication.entity.Project;
import com.org.ticketmanagementapplication.entity.ProjectStatus;
import com.org.ticketmanagementapplication.entity.Role;
import com.org.ticketmanagementapplication.entity.Ticket;
import com.org.ticketmanagementapplication.entity.TicketPriority;
import com.org.ticketmanagementapplication.entity.TicketStatus;
import com.org.ticketmanagementapplication.entity.User;
import com.org.ticketmanagementapplication.repository.CommentRepository;
import com.org.ticketmanagementapplication.repository.NotificationRepository;
import com.org.ticketmanagementapplication.repository.ProjectRepository;
import com.org.ticketmanagementapplication.repository.TicketRepository;
import com.org.ticketmanagementapplication.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.Set;

@Component
public class DataSeeder implements CommandLineRunner {
    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;
    private final TicketRepository ticketRepository;
    private final CommentRepository commentRepository;
    private final NotificationRepository notificationRepository;
    private final PasswordEncoder encoder;

    public DataSeeder(UserRepository userRepository, ProjectRepository projectRepository,
                      TicketRepository ticketRepository, CommentRepository commentRepository,
                      NotificationRepository notificationRepository,
                      PasswordEncoder encoder) {
        this.userRepository = userRepository;
        this.projectRepository = projectRepository;
        this.ticketRepository = ticketRepository;
        this.commentRepository = commentRepository;
        this.notificationRepository = notificationRepository;
        this.encoder = encoder;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() == 0) {
            userRepository.save(user("Admin User", "admin@taskflow.com", "admin123", Role.ADMIN));
            userRepository.save(user("Manager User", "manager@taskflow.com", "manager123", Role.MANAGER));
            userRepository.save(user("Regular User", "user@taskflow.com", "user1234", Role.USER));
        }

        if (projectRepository.count() == 0) {
            User admin = findOrCreateUser("Admin User", "admin@taskflow.com", "admin123", Role.ADMIN);
            User manager = findOrCreateUser("Manager User", "manager@taskflow.com", "manager123", Role.MANAGER);
            User regular = findOrCreateUser("Regular User", "user@taskflow.com", "user1234", Role.USER);

            Project website = projectRepository.save(project("Website Redesign",
                    "Revamp the marketing website with a modern UI and improved performance.",
                    ProjectStatus.ACTIVE, admin, Set.of(manager, regular)));
            Project mobile = projectRepository.save(project("Mobile App v2",
                    "Second major release of the TaskFlow mobile application.",
                    ProjectStatus.ACTIVE, manager, Set.of(admin)));
            Project legacy = projectRepository.save(project("Legacy Migration",
                    "Migrate legacy ticket data into the new platform.",
                    ProjectStatus.ON_HOLD, admin, Set.of()));
            Project infra = projectRepository.save(project("Q4 Infrastructure",
                    "Cloud infrastructure upgrades and cost optimization.",
                    ProjectStatus.COMPLETED, manager, Set.of(regular)));

            if (ticketRepository.count() == 0) {
                ticketRepository.save(ticket("Fix login redirect loop", "Users get stuck after OAuth callback.",
                        TicketStatus.OPEN, TicketPriority.HIGH, website, regular, admin));
                ticketRepository.save(ticket("Add dark mode toggle", "Theme switch in header settings.",
                        TicketStatus.IN_PROGRESS, TicketPriority.MEDIUM, website, manager, admin));
                ticketRepository.save(ticket("Improve page load performance", "Lighthouse score below 60 on mobile.",
                        TicketStatus.OPEN, TicketPriority.CRITICAL, website, null, manager));
                ticketRepository.save(ticket("Update privacy policy page", "Legal review completed, publish new copy.",
                        TicketStatus.CLOSED, TicketPriority.LOW, website, regular, admin));
                ticketRepository.save(ticket("Push notification support", "FCM integration for ticket updates.",
                        TicketStatus.IN_REVIEW, TicketPriority.HIGH, mobile, admin, manager));
                ticketRepository.save(ticket("Offline mode for ticket list", "Cache last 50 tickets locally.",
                        TicketStatus.OPEN, TicketPriority.MEDIUM, mobile, regular, manager));
                ticketRepository.save(ticket("Biometric app lock", "Face ID / fingerprint unlock.",
                        TicketStatus.OPEN, TicketPriority.LOW, mobile, null, manager));
                ticketRepository.save(ticket("Crash on Android 12 startup", "Null pointer in splash activity.",
                        TicketStatus.IN_PROGRESS, TicketPriority.CRITICAL, mobile, admin, regular));
                ticketRepository.save(ticket("Migrate user avatars to CDN", "Move static assets off the app server.",
                        TicketStatus.OPEN, TicketPriority.MEDIUM, legacy, null, admin));
                ticketRepository.save(ticket("Validate legacy ticket IDs", "Some IDs collide after import.",
                        TicketStatus.IN_PROGRESS, TicketPriority.HIGH, legacy, manager, admin));
                ticketRepository.save(ticket("Archive 2023 tickets", "Move closed tickets older than 2 years.",
                        TicketStatus.CLOSED, TicketPriority.LOW, legacy, regular, admin));
                ticketRepository.save(ticket("Upgrade Kubernetes to 1.30", "Security patches and new scheduler.",
                        TicketStatus.CLOSED, TicketPriority.HIGH, infra, admin, manager));
                ticketRepository.save(ticket("Reduce cloud spend by 15%", "Rightsize instances, reserved instances.",
                        TicketStatus.IN_PROGRESS, TicketPriority.MEDIUM, infra, manager, admin));
                ticketRepository.save(ticket("Set up staging environment", "Mirror prod config for pre-release testing.",
                        TicketStatus.OPEN, TicketPriority.HIGH, infra, regular, manager));

                Ticket first = ticketRepository.findAll().get(0);
                if (commentRepository.count() == 0) {
                    commentRepository.save(comment(first, admin, "Reproduced on staging — happens every time after SSO login."));
                    commentRepository.save(comment(first, manager, "Can you share the HAR file? Need to check the token exchange."));
                    commentRepository.save(comment(first, regular, "Attached the network trace from my machine."));
                }

                if (notificationRepository.count() == 0) {
                    notificationRepository.save(notification(manager, "TICKET_ASSIGNED",
                            "You were assigned ticket: " + first.getTitle(), first));
                    notificationRepository.save(notification(regular, "STATUS_CHANGED",
                            "Ticket \"" + first.getTitle() + "\" moved from OPEN to IN_PROGRESS", first));
                }
            }
        }
    }

    private User findOrCreateUser(String name, String email, String pwd, Role role) {
        return userRepository.findByEmail(email)
                .orElseGet(() -> userRepository.save(user(name, email, pwd, role)));
    }

    private User user(String name, String email, String pwd, Role role) {
        User u = new User();
        u.setName(name);
        u.setEmail(email);
        u.setPassword(encoder.encode(pwd));
        u.setRole(role);
        return u;
    }

    private Comment comment(Ticket ticket, User author, String content) {
        Comment c = new Comment();
        c.setTicket(ticket);
        c.setAuthor(author);
        c.setContent(content);
        return c;
    }

    private Notification notification(User recipient, String type, String message, Ticket ticket) {
        Notification n = new Notification();
        n.setRecipient(recipient);
        n.setType(type);
        n.setMessage(message);
        n.setTicket(ticket);
        return n;
    }

    private Ticket ticket(String title, String description, TicketStatus status,
                          TicketPriority priority, Project project, User assignee, User reporter) {
        Ticket t = new Ticket();
        t.setTitle(title);
        t.setDescription(description);
        t.setStatus(status);
        t.setPriority(priority);
        t.setProject(project);
        t.setAssignee(assignee);
        t.setReporter(reporter);
        return t;
    }

    private Project project(String name, String description, ProjectStatus status, User owner, Set<User> members) {
        Project p = new Project();
        p.setName(name);
        p.setDescription(description);
        p.setStatus(status);
        p.setOwner(owner);
        p.getMembers().addAll(members);
        return p;
    }
}
