-- Subset of scripts/oracle/01_pkg_sonido_vivo.sql for testing REFRESH_TOKEN JPA adapter on H2 Oracle mode.
CREATE SEQUENCE seq_refresh_token START WITH 1 INCREMENT BY 1;

CREATE TABLE refresh_token (
    id NUMBER(10) PRIMARY KEY,
    username VARCHAR2(50) NOT NULL,
    token_hash VARCHAR2(64) NOT NULL UNIQUE,
    expira_en TIMESTAMP NOT NULL,
    revocado CHAR(1) NOT NULL,
    creado_en TIMESTAMP NOT NULL
);
