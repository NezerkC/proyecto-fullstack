-- Subset of scripts/oracle/01_pkg_sonido_vivo.sql (same table and column names) with sample sales.
CREATE TABLE cliente (
    id_cliente NUMBER(6) PRIMARY KEY, rut VARCHAR2(12) NOT NULL, nombres VARCHAR2(100) NOT NULL,
    apellidos VARCHAR2(100) NOT NULL, email VARCHAR2(254) NOT NULL, telefono VARCHAR2(25) NOT NULL,
    comuna VARCHAR2(100) NOT NULL, region VARCHAR2(100) NOT NULL,
    activo CHAR(1) DEFAULT 'S' NOT NULL
);
CREATE TABLE venta (
    id_venta NUMBER(8) PRIMARY KEY, nro_boleta NUMBER(8) NOT NULL, fecha_venta DATE NOT NULL,
    id_cliente NUMBER(6) NOT NULL REFERENCES cliente, subtotal NUMBER(10) NOT NULL,
    descuento NUMBER(10) NOT NULL, total NUMBER(10) NOT NULL, estado_venta VARCHAR2(20) NOT NULL
);
CREATE TABLE detalle_venta (
    id_detalle NUMBER(10) PRIMARY KEY, id_venta NUMBER(8) NOT NULL REFERENCES venta,
    codigo_producto VARCHAR2(50) NOT NULL, cantidad NUMBER(4) NOT NULL,
    precio_unitario NUMBER(10) NOT NULL, subtotal_linea NUMBER(10) NOT NULL
);

INSERT INTO cliente VALUES (1, '15.482.913-4', 'Carlos', 'Valenzuela Pinto', 'c@correo.cl', '+56911111111', 'Viña del Mar', 'Valparaíso', 'S');
INSERT INTO cliente VALUES (2, '18.324.571-K', 'Valentina', 'Morales Soto', 'v@correo.cl', '+56922222222', 'Valparaíso', 'Valparaíso', 'N');

INSERT INTO venta VALUES (1001, 5001, TIMESTAMP '2026-11-28 09:00:00', 1, 300000, 0, 300000, 'LIQUIDADA');
INSERT INTO venta VALUES (1002, 5002, TIMESTAMP '2026-11-29 12:30:00', 2, 45000, 0, 45000, 'PENDIENTE');
INSERT INTO venta VALUES (1003, 5003, TIMESTAMP '2026-11-30 18:00:00', 1, 90000, 0, 90000, 'PENDIENTE');

INSERT INTO detalle_venta VALUES (2, 1001, 'A-BOS-DS1-01', 1, 100000, 100000);
INSERT INTO detalle_venta VALUES (1, 1001, 'G-FND-STRAT-01', 2, 100000, 200000);
INSERT INTO detalle_venta VALUES (3, 1002, 'A-ERN-REG-01', 3, 15000, 45000);
INSERT INTO detalle_venta VALUES (4, 1003, 'A-ERN-REG-01', 6, 15000, 90000);
