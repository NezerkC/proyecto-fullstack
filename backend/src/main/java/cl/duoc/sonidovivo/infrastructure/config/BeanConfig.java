package cl.duoc.sonidovivo.infrastructure.config;

import cl.duoc.sonidovivo.application.port.in.CustomerUseCase;
import cl.duoc.sonidovivo.application.port.in.DashboardUseCase;
import cl.duoc.sonidovivo.application.port.in.OracleIntegrationUseCase;
import cl.duoc.sonidovivo.application.port.in.ProductUseCase;
import cl.duoc.sonidovivo.application.port.in.ReceiptQueryUseCase;
import cl.duoc.sonidovivo.application.port.in.RefreshTokenUseCase;
import cl.duoc.sonidovivo.application.port.in.UserManagementUseCase;
import cl.duoc.sonidovivo.application.service.CustomerService;
import cl.duoc.sonidovivo.application.service.DashboardService;
import cl.duoc.sonidovivo.application.service.OracleIntegrationService;
import cl.duoc.sonidovivo.application.service.ProductService;
import cl.duoc.sonidovivo.application.service.ReceiptService;
import cl.duoc.sonidovivo.application.service.RefreshTokenService;
import cl.duoc.sonidovivo.application.service.UserService;
import cl.duoc.sonidovivo.domain.port.out.CustomerAccountPort;
import cl.duoc.sonidovivo.domain.port.out.CustomerRepositoryPort;
import cl.duoc.sonidovivo.domain.port.out.DashboardMetricsPort;
import cl.duoc.sonidovivo.domain.port.out.OracleSalesPort;
import cl.duoc.sonidovivo.domain.port.out.PasswordHasherPort;
import cl.duoc.sonidovivo.domain.port.out.ProductRepositoryPort;
import cl.duoc.sonidovivo.domain.port.out.ReceiptQueryPort;
import cl.duoc.sonidovivo.domain.port.out.RefreshTokenRepositoryPort;
import cl.duoc.sonidovivo.domain.port.out.UserRepositoryPort;
import cl.duoc.sonidovivo.infrastructure.adapter.out.security.OracleCustomerAccountAdapter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

/**
 * Spring configuration wiring pure Java application services with outbound persistence adapters.
 */
@Configuration
public class BeanConfig {

    @Bean
    public ProductUseCase productUseCase(ProductRepositoryPort productRepositoryPort) {
        return new ProductService(productRepositoryPort);
    }

    @Bean
    public CustomerUseCase customerUseCase(CustomerRepositoryPort customerRepositoryPort) {
        return new CustomerService(customerRepositoryPort);
    }

    @Bean
    public DashboardUseCase dashboardUseCase(
            DashboardMetricsPort dashboardMetricsPort,
            ProductRepositoryPort productRepositoryPort
    ) {
        return new DashboardService(dashboardMetricsPort, productRepositoryPort);
    }

    @Bean
    public OracleIntegrationUseCase oracleIntegrationUseCase(
            OracleSalesPort oracleSalesPort,
            ProductRepositoryPort productRepositoryPort,
            CustomerRepositoryPort customerRepositoryPort
    ) {
        return new OracleIntegrationService(
                oracleSalesPort,
                productRepositoryPort,
                customerRepositoryPort
        );
    }

    @Bean
    public ReceiptQueryUseCase receiptQueryUseCase(
            ReceiptQueryPort receiptQueryPort,
            CustomerAccountPort customerAccountPort
    ) {
        return new ReceiptService(receiptQueryPort, customerAccountPort);
    }

    @Bean
    public UserManagementUseCase userManagementUseCase(
            UserRepositoryPort userRepositoryPort,
            PasswordHasherPort passwordHasherPort
    ) {
        return new UserService(userRepositoryPort, passwordHasherPort);
    }

    @Bean
    public RefreshTokenUseCase refreshTokenUseCase(
            RefreshTokenRepositoryPort refreshTokenRepositoryPort,
            @Value("${app.jwt.refresh-expiration-ms:604800000}") long refreshExpirationMs
    ) {
        return new RefreshTokenService(refreshTokenRepositoryPort, refreshExpirationMs);
    }

    @Bean
    @Primary
    @ConditionalOnBean(UserRepositoryPort.class)
    public CustomerAccountPort oracleCustomerAccountAdapter(UserRepositoryPort userRepositoryPort) {
        return new OracleCustomerAccountAdapter(userRepositoryPort);
    }
}
