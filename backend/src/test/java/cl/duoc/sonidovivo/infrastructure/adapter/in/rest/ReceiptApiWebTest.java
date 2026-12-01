package cl.duoc.sonidovivo.infrastructure.adapter.in.rest;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import cl.duoc.sonidovivo.application.port.in.ReceiptQueryUseCase;
import cl.duoc.sonidovivo.application.service.ReceiptService;
import cl.duoc.sonidovivo.domain.model.Receipt;
import cl.duoc.sonidovivo.domain.model.ReceiptLine;
import cl.duoc.sonidovivo.domain.model.ReceiptStatus;
import cl.duoc.sonidovivo.domain.port.out.CustomerAccountPort;
import cl.duoc.sonidovivo.domain.port.out.ReceiptQueryPort;
import cl.duoc.sonidovivo.infrastructure.adapter.out.security.ConfiguredCustomerAccountAdapter;
import cl.duoc.sonidovivo.infrastructure.config.CorsConfig;
import cl.duoc.sonidovivo.infrastructure.config.JwtAuthenticationFilter;
import cl.duoc.sonidovivo.infrastructure.config.JwtService;
import cl.duoc.sonidovivo.infrastructure.config.SecurityConfig;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/**
 * Receipt endpoints for the three roles. Security, JWT, the real {@link ReceiptService} and the account
 * adapter are wired together; only the Oracle query port is mocked.
 */
@WebMvcTest(controllers = ReceiptController.class)
@Import({SecurityConfig.class, JwtService.class, JwtAuthenticationFilter.class, CorsConfig.class,
        GlobalExceptionHandler.class, ConfiguredCustomerAccountAdapter.class,
        ReceiptApiWebTest.UseCaseConfig.class})
@TestPropertySource(properties = {
        "app.security.cliente-username=usuario",
        "app.security.cliente-customer-id=1"
})
class ReceiptApiWebTest {

    @TestConfiguration
    static class UseCaseConfig {
        @Bean
        ReceiptQueryUseCase receiptQueryUseCase(ReceiptQueryPort port, CustomerAccountPort accounts) {
            return new ReceiptService(port, accounts);
        }
    }

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private ReceiptQueryPort receiptQueryPort;

    private MockHttpServletRequestBuilder as(String username, String role, MockHttpServletRequestBuilder request) {
        String token = jwtService.generateToken(username, List.of(new SimpleGrantedAuthority(role)));
        return request.header(HttpHeaders.AUTHORIZATION, "Bearer " + token);
    }

    private static Receipt receiptOf(String customerId) {
        return new Receipt(1001, 5001, LocalDateTime.of(2026, 11, 30, 10, 15), ReceiptStatus.PENDIENTE,
                customerId, "15.482.913-4", "Carlos Valenzuela Pinto", 849_990, 0, 849_990,
                List.of(new ReceiptLine("G-FND-STRAT-01", 1, 849_990, 849_990)));
    }

    @ParameterizedTest
    @CsvSource({"admin,ROLE_ADMIN", "vendedor,ROLE_VENDEDOR"})
    void staffListsAllReceipts(String username, String role) throws Exception {
        when(receiptQueryPort.findReceipts(null, null, 0, 20)).thenReturn(List.of(receiptOf("3")));

        mvc.perform(as(username, role, get("/api/v1/boletas")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].reference").value("BOL-5001"))
                .andExpect(jsonPath("$[0].customerId").value("3"))
                .andExpect(jsonPath("$[0].totalClp").value(849990))
                .andExpect(jsonPath("$[0].lines").doesNotExist());
    }

    @Test
    void customerListUsesOwnCustomerEvenIfTheRequestAsksForAnother() throws Exception {
        when(receiptQueryPort.findReceipts("1", null, 0, 20)).thenReturn(List.of(receiptOf("1")));

        mvc.perform(as("usuario", "ROLE_CLIENTE", get("/api/v1/boletas?customerId=2")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].customerId").value("1"));

        verify(receiptQueryPort).findReceipts("1", null, 0, 20);
    }

    @Test
    void paginationAndStatusFilterArePassedDown() throws Exception {
        mvc.perform(as("admin", "ROLE_ADMIN", get("/api/v1/boletas?page=2&size=5&estado=liquidada")))
                .andExpect(status().isOk());

        verify(receiptQueryPort).findReceipts(null, ReceiptStatus.LIQUIDADA, 2, 5);
    }

    @ParameterizedTest
    @CsvSource({"estado=PAGADA", "page=-1", "size=0", "size=101", "page=abc"})
    void invalidQueryParametersReturn400(String query) throws Exception {
        mvc.perform(as("admin", "ROLE_ADMIN", get("/api/v1/boletas?" + query)))
                .andExpect(status().isBadRequest());
    }

    @ParameterizedTest
    @CsvSource({"admin,ROLE_ADMIN", "vendedor,ROLE_VENDEDOR", "usuario,ROLE_CLIENTE"})
    void allowedRolesReadDetailWithLines(String username, String role) throws Exception {
        when(receiptQueryPort.findById(1001)).thenReturn(Optional.of(receiptOf("1")));

        mvc.perform(as(username, role, get("/api/v1/boletas/1001")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.receiptNumber").value(5001))
                .andExpect(jsonPath("$.status").value("PENDIENTE"))
                .andExpect(jsonPath("$.lines[0].productCode").value("G-FND-STRAT-01"))
                .andExpect(jsonPath("$.lines[0].lineTotalClp").value(849990));
    }

    @Test
    void customerGets403OnForeignReceipt() throws Exception {
        when(receiptQueryPort.findById(1001)).thenReturn(Optional.of(receiptOf("2")));

        mvc.perform(as("usuario", "ROLE_CLIENTE", get("/api/v1/boletas/1001")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.customerName").doesNotExist());
    }

    @Test
    void missingReceiptReturns404() throws Exception {
        when(receiptQueryPort.findById(9999)).thenReturn(Optional.empty());

        mvc.perform(as("admin", "ROLE_ADMIN", get("/api/v1/boletas/9999")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void withoutTokenReturns401() throws Exception {
        mvc.perform(get("/api/v1/boletas")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/boletas/1001")).andExpect(status().isUnauthorized());
    }

    @Test
    void receiptsCannotBeWritten() throws Exception {
        mvc.perform(as("vendedor", "ROLE_VENDEDOR", post("/api/v1/boletas")))
                .andExpect(status().is4xxClientError());
    }
}
