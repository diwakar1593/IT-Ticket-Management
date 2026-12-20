
package com.itticket.controller;

import com.itticket.exception.ResourceNotFoundException;
import com.itticket.service.TicketService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {
    "app.jwt.secret=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
    "app.jwt.expiration-ms=900000",
    "app.jwt.issuer=it-ticket-management"
})
@AutoConfigureMockMvc(addFilters = false)
class TicketControllerExceptionTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private TicketService ticketService;

    // Test 1: Ticket does not exist -> 404
    @Test
    void getTicketById_whenTicketDoesNotExist_returns404() throws Exception {

        UUID ticketId = UUID.randomUUID();

        when(ticketService.getTicketById(ticketId))
                .thenThrow(new ResourceNotFoundException(
                        "Ticket not found: " + ticketId
                ));

        mockMvc.perform(get("/api/v1/tickets/{id}", ticketId))
                .andExpect(status().isNotFound())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value(
                        "Ticket not found: " + ticketId
                ))
                .andExpect(jsonPath("$.path").value(
                        "/api/v1/tickets/" + ticketId
                ));
    }

    // Test 2: Invalid page size -> 400
    @Test
    void getTickets_whenPageSizeExceedsLimit_returns400() throws Exception {

        mockMvc.perform(get("/api/v1/tickets")
                        .param("page", "0")
                        .param("size", "200"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.path").value("/api/v1/tickets"));
    }

    // Test 3: Invalid UUID -> 400
    @Test
    void getTicketById_whenUuidIsInvalid_returns400() throws Exception {

        mockMvc.perform(get("/api/v1/tickets/{id}", "invalid-uuid"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.path").value(
                        "/api/v1/tickets/invalid-uuid"
                ));
    }

    // Test 4: Unexpected exception -> 500
    @Test
    void getTicketById_whenUnexpectedExceptionOccurs_returns500() throws Exception {

        UUID ticketId = UUID.randomUUID();

        when(ticketService.getTicketById(ticketId))
                .thenThrow(new IllegalStateException(
                        "Sensitive internal database error"
                ));

        mockMvc.perform(get("/api/v1/tickets/{id}", ticketId))
                .andExpect(status().isInternalServerError())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.message").exists())
                .andExpect(jsonPath("$.path").value(
                        "/api/v1/tickets/" + ticketId
                ))
                .andExpect(content().string(
                        org.hamcrest.Matchers.not(
                                org.hamcrest.Matchers.containsString(
                                        "Sensitive internal database error"
                                )
                        )
                ));
    }
}
