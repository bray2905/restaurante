-- Base de datos PostgreSQL para Supabase
-- Proyecto: Primitivos Restaurante
-- Script completo: tablas principales + mejoras

-- TABLA USUARIOS
CREATE TABLE IF NOT EXISTS usuarios (
    id               SERIAL PRIMARY KEY,
    username         VARCHAR(50) UNIQUE NOT NULL,
    password_hash    VARCHAR(255) NOT NULL,
    nombre_completo  VARCHAR(100),
    rol              VARCHAR(20) DEFAULT 'admin' CHECK (rol IN ('admin','empleado')),
    email            VARCHAR(100),
    activo           BOOLEAN DEFAULT TRUE,
    fecha_creacion   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ultimo_acceso    TIMESTAMP NULL
);

INSERT INTO usuarios (username, password_hash, nombre_completo, rol)
VALUES ('admin', 'CAMBIAR_CON_SETUP_PASSWORD', 'Administrador', 'admin')
ON CONFLICT (username) DO NOTHING;

-- TABLA PRODUCTOS
CREATE TABLE IF NOT EXISTS productos (
    id                  SERIAL PRIMARY KEY,
    nombre              VARCHAR(100) NOT NULL,
    categoria           VARCHAR(20) NOT NULL CHECK (categoria IN ('Entradas','Platos','Cócteles','Bebidas','Postres','Otros')),
    precio              DECIMAL(10,2) NOT NULL,
    stock               INTEGER DEFAULT 50,
    estado              VARCHAR(20) DEFAULT 'disponible' CHECK (estado IN ('disponible','agotado')),
    descripcion         TEXT,
    imagen_url          VARCHAR(500),
    fecha_creacion      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- TABLA MESAS
CREATE TABLE IF NOT EXISTS mesas (
    id                  SERIAL PRIMARY KEY,
    numero              INTEGER NOT NULL UNIQUE,
    capacidad           INTEGER NOT NULL,
    estado              VARCHAR(20) DEFAULT 'disponible' CHECK (estado IN ('disponible','ocupada','reservada','mantenimiento')),
    pedido_actual       INTEGER NULL,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO mesas (numero, capacidad, estado) VALUES
(1,2,'disponible'),(2,2,'disponible'),(3,2,'disponible'),(4,2,'disponible'),
(5,4,'disponible'),(6,4,'disponible'),(7,4,'disponible'),(8,4,'disponible'),
(9,6,'disponible'),(10,6,'disponible'),(11,6,'disponible'),(12,6,'disponible')
ON CONFLICT (numero) DO NOTHING;

-- TABLA CLIENTES
CREATE TABLE IF NOT EXISTS clientes (
    id               SERIAL PRIMARY KEY,
    nombre           VARCHAR(100) NOT NULL,
    tipo_documento   VARCHAR(10) DEFAULT 'CC' CHECK (tipo_documento IN ('CC','NIT','CE','PAS')),
    numero_documento VARCHAR(20) UNIQUE,
    telefono         VARCHAR(20),
    email            VARCHAR(100),
    direccion        VARCHAR(200),
    total_compras    DECIMAL(12,2) DEFAULT 0,
    ultima_visita    TIMESTAMP NULL,
    fecha_registro   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    activo           BOOLEAN DEFAULT TRUE
);

-- TABLA PEDIDOS
CREATE TABLE IF NOT EXISTS pedidos (
    id                  SERIAL PRIMARY KEY,
    cliente_id          INTEGER,
    cliente_nombre      VARCHAR(100),
    mesa_id             INTEGER,
    total               DECIMAL(10,2) NOT NULL,
    estado              VARCHAR(20) DEFAULT 'pendiente' CHECK (estado IN ('pendiente','en-proceso','completado','cancelado')),
    fecha_pedido        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE SET NULL,
    FOREIGN KEY (mesa_id)    REFERENCES mesas(id)    ON DELETE SET NULL
);

-- TABLA DETALLES DE LOS PEDIDOS
CREATE TABLE IF NOT EXISTS detalle_pedidos (
    id               SERIAL PRIMARY KEY,
    pedido_id        INTEGER NOT NULL,
    producto_id      INTEGER NOT NULL,
    producto_nombre  VARCHAR(100),
    cantidad         INTEGER NOT NULL,
    precio_unitario  DECIMAL(10,2) NOT NULL,
    subtotal         DECIMAL(10,2) GENERATED ALWAYS AS (cantidad * precio_unitario) STORED,
    FOREIGN KEY (pedido_id)   REFERENCES pedidos(id)   ON DELETE CASCADE,
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE RESTRICT
);

-- TABLA RESERVAS JUEGOS
CREATE TABLE IF NOT EXISTS reservas_juegos (
    id             SERIAL PRIMARY KEY,
    cliente_id     INTEGER,
    cliente_nombre VARCHAR(100),
    telefono       VARCHAR(20),
    juego          VARCHAR(20) NOT NULL CHECK (juego IN ('Billares','Futbolín','Bolos','Ping Pong')),
    fecha          DATE NOT NULL,
    hora           TIME NOT NULL,
    duracion       INTEGER NOT NULL,
    precio_hora    DECIMAL(10,2) NOT NULL,
    total          DECIMAL(10,2) GENERATED ALWAYS AS (precio_hora * duracion) STORED,
    estado         VARCHAR(20) DEFAULT 'confirmada' CHECK (estado IN ('confirmada','completada','cancelada')),
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE SET NULL
);

-- TABLA FACTURAS
CREATE TABLE IF NOT EXISTS facturas (
    id               SERIAL PRIMARY KEY,
    numero_factura   VARCHAR(20) UNIQUE NOT NULL,
    cliente_id       INTEGER,
    tipo_documento   VARCHAR(10) DEFAULT 'CC' CHECK (tipo_documento IN ('CC','NIT','CE','PAS')),
    numero_documento VARCHAR(20),
    cliente_nombre   VARCHAR(100),
    email            VARCHAR(100),
    telefono         VARCHAR(20),
    direccion        VARCHAR(200),
    subtotal         DECIMAL(10,2) NOT NULL,
    iva              DECIMAL(10,2) NOT NULL,
    total            DECIMAL(10,2) NOT NULL,
    cufe             VARCHAR(60) UNIQUE NOT NULL,
    resolucion_dian  VARCHAR(30),
    estado           VARCHAR(20) DEFAULT 'generada' CHECK (estado IN ('generada','pagada','anulada')),
    fecha_emision    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE SET NULL
);

-- TABLA DETALLE_FACTURAS
CREATE TABLE IF NOT EXISTS detalle_facturas (
    id            SERIAL PRIMARY KEY,
    factura_id    INTEGER NOT NULL,
    descripcion   VARCHAR(200) NOT NULL,
    cantidad      INTEGER NOT NULL,
    valor_unitario DECIMAL(10,2) NOT NULL,
    subtotal      DECIMAL(10,2) GENERATED ALWAYS AS (cantidad * valor_unitario) STORED,
    FOREIGN KEY (factura_id) REFERENCES facturas(id) ON DELETE CASCADE
);

-- TABLA CONFIGURACION
CREATE TABLE IF NOT EXISTS configuracion (
    id                  SERIAL PRIMARY KEY,
    clave               VARCHAR(50) UNIQUE NOT NULL,
    valor               TEXT NOT NULL,
    descripcion         VARCHAR(200),
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO configuracion (clave, valor, descripcion) VALUES
('razon_social',     'Primitivos Restaurante Bar SAS',  'Razón social'),
('nit',              '901.234.567-8',                   'NIT del establecimiento'),
('resolucion_dian',  '18740012345678',                  'Resolución DIAN'),
('iva_porcentaje',   '19',                              'Porcentaje de IVA'),
('retencion_fuente', '2.5',                             'Retención en la fuente'),
('direccion',        'Centro Comercial Multiplaza, Bogotá', 'Dirección'),
('telefono',         '300 750 9970',                    'Teléfono de contacto')
ON CONFLICT (clave) DO NOTHING;

-- ÍNDICES principales
CREATE INDEX IF NOT EXISTS idx_pedidos_fecha    ON pedidos(fecha_pedido);
CREATE INDEX IF NOT EXISTS idx_pedidos_estado   ON pedidos(estado);
CREATE INDEX IF NOT EXISTS idx_pedidos_cliente  ON pedidos(cliente_id);
CREATE INDEX IF NOT EXISTS idx_reservas_fecha   ON reservas_juegos(fecha);
CREATE INDEX IF NOT EXISTS idx_facturas_fecha   ON facturas(fecha_emision);
CREATE INDEX IF NOT EXISTS idx_productos_cat    ON productos(categoria);
CREATE INDEX IF NOT EXISTS idx_clientes_doc     ON clientes(numero_documento);

-- ===========================================
-- MEJORAS ADICIONALES
-- ===========================================

-- 1. TABLA JUEGOS (para hacer dinámicos los juegos en lugar de hardcodear)
CREATE TABLE IF NOT EXISTS juegos (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) UNIQUE NOT NULL,
    precio_hora DECIMAL(10,2) NOT NULL,
    descripcion TEXT,
    icono VARCHAR(50) DEFAULT 'fas fa-gamepad',
    activo BOOLEAN DEFAULT TRUE,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO juegos (nombre, precio_hora, descripcion, icono) VALUES
('Billares', 15000, 'Mesas profesionales con iluminación ambiente.', 'fas fa-circle'),
('Futbolín', 12000, 'Mesas de futbolín profesional para partidos intensos.', 'fas fa-futbol'),
('Bolos', 20000, 'Pistas de bolera y mini bolera con ambiente neón.', 'fas fa-bowling-ball'),
('Ping Pong', 10000, 'Mesas profesionales para torneos y diversión.', 'fas fa-table-tennis')
ON CONFLICT (nombre) DO NOTHING;

-- 2. TABLA RESERVAS_MESAS (para reservas de mesas del restaurante)
CREATE TABLE IF NOT EXISTS reservas_mesas (
    id SERIAL PRIMARY KEY,
    cliente_id INTEGER,
    cliente_nombre VARCHAR(100) NOT NULL,
    telefono VARCHAR(20) NOT NULL,
    email VARCHAR(100),
    mesa_id INTEGER,
    fecha DATE NOT NULL,
    hora TIME NOT NULL,
    personas INTEGER NOT NULL,
    estado VARCHAR(20) DEFAULT 'confirmada' CHECK (estado IN ('confirmada','completada','cancelada','no-show')),
    notas TEXT,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cliente_id) REFERENCES clientes(id) ON DELETE SET NULL,
    FOREIGN KEY (mesa_id) REFERENCES mesas(id) ON DELETE SET NULL
);

-- 3. TABLA HORARIOS (para horarios de atención)
CREATE TABLE IF NOT EXISTS horarios (
    id SERIAL PRIMARY KEY,
    dia VARCHAR(10) UNIQUE NOT NULL CHECK (dia IN ('lunes','martes','miercoles','jueves','viernes','sabado','domingo')),
    apertura TIME,
    cierre TIME,
    cerrado BOOLEAN DEFAULT FALSE,
    fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO horarios (dia, apertura, cierre, cerrado) VALUES
('lunes', '12:00', '23:45', FALSE),
('martes', '12:00', '23:45', FALSE),
('miercoles', '12:00', '23:45', FALSE),
('jueves', '12:00', '23:45', FALSE),
('viernes', '12:00', '23:45', FALSE),
('sabado', '12:00', '23:45', FALSE),
('domingo', '12:00', '23:45', FALSE)
ON CONFLICT (dia) DO NOTHING;

-- 4. TABLA PROMOCIONES (para ofertas y descuentos)
CREATE TABLE IF NOT EXISTS promociones (
    id SERIAL PRIMARY KEY,
    titulo VARCHAR(100) NOT NULL,
    descripcion TEXT,
    tipo VARCHAR(20) DEFAULT 'descuento' CHECK (tipo IN ('descuento','2x1','combo')),
    valor DECIMAL(10,2), -- porcentaje o monto fijo
    producto_id INTEGER, -- si es para producto específico
    categoria VARCHAR(20), -- si es para categoría
    fecha_inicio DATE,
    fecha_fin DATE,
    activo BOOLEAN DEFAULT TRUE,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (producto_id) REFERENCES productos(id) ON DELETE CASCADE
);

-- 5. Agregar campos útiles a productos
ALTER TABLE productos ADD COLUMN IF NOT EXISTS tiempo_preparacion INTEGER; -- en minutos
ALTER TABLE productos ADD COLUMN IF NOT EXISTS calorias INTEGER;
ALTER TABLE productos ADD COLUMN IF NOT EXISTS alergenos TEXT; -- separados por coma

-- 6. TABLA PROVEEDORES (para trazabilidad)
CREATE TABLE IF NOT EXISTS proveedores (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    contacto VARCHAR(100),
    telefono VARCHAR(20),
    email VARCHAR(100),
    activo BOOLEAN DEFAULT TRUE,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Relación producto-proveedor
ALTER TABLE productos ADD COLUMN IF NOT EXISTS proveedor_id INTEGER REFERENCES proveedores(id);

-- 8. TABLA GASTOS (para contabilidad básica)
CREATE TABLE IF NOT EXISTS gastos (
    id SERIAL PRIMARY KEY,
    descripcion VARCHAR(200) NOT NULL,
    categoria VARCHAR(50) DEFAULT 'otros' CHECK (categoria IN ('personal','insumos','servicios','mantenimiento','otros')),
    monto DECIMAL(10,2) NOT NULL,
    fecha DATE NOT NULL,
    proveedor_id INTEGER,
    usuario_id INTEGER,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (proveedor_id) REFERENCES proveedores(id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

-- 9. ÍNDICES adicionales
CREATE INDEX IF NOT EXISTS idx_reservas_mesas_fecha ON reservas_mesas(fecha);
CREATE INDEX IF NOT EXISTS idx_gastos_fecha ON gastos(fecha);
CREATE INDEX IF NOT EXISTS idx_promociones_activas ON promociones(activo, fecha_inicio, fecha_fin);