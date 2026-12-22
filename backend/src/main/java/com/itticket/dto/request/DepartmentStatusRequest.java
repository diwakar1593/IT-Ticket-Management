
package com.itticket.dto.request;

import jakarta.validation.constraints.NotNull;

/**
 * Request DTO for changing department active status.
 */
public class DepartmentStatusRequest {

    /**
     * true  = Activate department
     * false = Deactivate department
     */
    @NotNull(message = "Department active status is required")
    private Boolean active;

    public DepartmentStatusRequest() {
    }

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }
}
