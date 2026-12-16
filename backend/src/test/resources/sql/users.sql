-- Subset of scripts/oracle/01_pkg_sonido_vivo.sql for testing USUARIO JPA + security adapters on H2 Oracle mode.
CREATE SEQUENCE seq_usuario START WITH 4 INCREMENT BY 1;

CREATE TABLE cliente (
    id_cliente NUMBER(6) PRIMARY KEY,
    rut VARCHAR2(12) NOT NULL,
    nombres VARCHAR2(100) NOT NULL,
    apellidos VARCHAR2(100) NOT NULL,
    email VARCHAR2(254) NOT NULL,
    telefono VARCHAR2(25) NOT NULL,
    comuna VARCHAR2(100) NOT NULL,
    region VARCHAR2(100) NOT NULL,
    activo CHAR(1) DEFAULT 'S' NOT NULL
);

CREATE TABLE usuario (
    id NUMBER(10) PRIMARY KEY,
    username VARCHAR2(50) NOT NULL UNIQUE,
    password VARCHAR2(60) NOT NULL,
    role VARCHAR2(20) NOT NULL,
    email VARCHAR2(254) NOT NULL UNIQUE,
    cliente_id NUMBER(6) REFERENCES cliente,
    activo CHAR(1) NOT NULL
);

INSERT INTO cliente VALUES (1, '15.482.913-4', 'Carlos', 'Valenzuela Pinto', 'c@correo.cl', '+56911111111', 'Viña del Mar', 'Valparaíso', 'S');

INSERT INTO usuario VALUES (1, 'admin', '$2a$10$7aFHK8tk82ntaZ.cqSrnTuxqGTLXDcdv8X3PgObis.5t0UGMPzKeO', 'ADMIN', 'admin@sonidovivo.cl', NULL, 'S');
INSERT INTO usuario VALUES (2, 'vendedor', '$2a$10$Cw0Lr.mdcnJ4g0nlY9zRoeHYsUD72cJ61fuAkUAF.dWRtiayrHQLm', 'VENDEDOR', 'vendedor@sonidovivo.cl', NULL, 'S');
INSERT INTO usuario VALUES (3, 'usuario', '$2a$10$4B/DlHkyYD5lPXZ48vkXxuzFNxHr0vCKd4YkVoovpagGd2fp2iWE.', 'CLIENTE', 'usuario@sonidovivo.cl', 1, 'S');
