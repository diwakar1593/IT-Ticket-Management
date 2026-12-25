package com.itticket.specification;

import com.itticket.entity.Ticket;
import com.itticket.entity.AppUser;
import com.itticket.enums.UserRole;
import org.springframework.data.jpa.domain.Specification;

import java.util.Locale;
import java.util.UUID;

public final class TicketSpecification {

    private TicketSpecification() {
    }

    public static Specification<Ticket> build(
            String status,
            String priority,
            UUID categoryId,
            AppUser currentUser) {

        Specification<Ticket> spec =
                (root, query, cb) -> cb.conjunction();

        // Filter by ticket status
        if (status != null && !status.isBlank()) {
            String statusCode = status.trim().toUpperCase(Locale.ROOT);

            spec = spec.and((root, query, cb) ->
                    cb.equal(
                            root.get("status").get("code"),
                            statusCode
                    )
            );
        }

        // Filter by ticket priority
        if (priority != null && !priority.isBlank()) {
            String priorityCode =
                    priority.trim().toUpperCase(Locale.ROOT);

            spec = spec.and((root, query, cb) ->
                    cb.equal(
                            root.get("priority").get("code"),
                            priorityCode
                    )
            );
        }

        // Filter by category ID
        if (categoryId != null) {
            spec = spec.and((root, query, cb) ->
                    cb.equal(
                            root.get("category").get("id"),
                            categoryId
                    )
            );
        }

        // Apply role-based ticket visibility
        switch (currentUser.getRole()) {

            case ADMIN:
                // Admin can view all tickets
                break;

            case EMPLOYEE:
                spec = spec.and((root, query, cb) ->
                        cb.equal(
                                root.get("requester").get("id"),
                                currentUser.getId()
                        )
                );
                break;

            case SUPPORT_ENGINEER:
                spec = spec.and((root, query, cb) ->
                        cb.equal(
                                root.get("assignedTo").get("id"),
                                currentUser.getId()
                        )
                );
                break;

            case MANAGER:
                if (currentUser.getDepartment() == null) {
                    return (root, query, cb) -> cb.disjunction();
                }

                spec = spec.and((root, query, cb) ->
                        cb.equal(
                                root.get("requester")
                                        .get("department")
                                        .get("id"),
                                currentUser.getDepartment().getId()
                        )
                );
                break;
        }

        return spec;
    }
}

