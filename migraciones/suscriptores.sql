-- Suscriptores del boletín (base de datos D1 "corredera-boletin" en Cloudflare; NUNCA en este repositorio).
CREATE TABLE IF NOT EXISTS suscriptores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  token TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'pendiente',   -- pendiente | activo | baja
  confirmacion_enviada INTEGER NOT NULL DEFAULT 0,
  creado TEXT NOT NULL,
  confirmado TEXT,
  ultimo_boletin TEXT                         -- lunes (AAAA-MM-DD) del último boletín enviado
);
CREATE INDEX IF NOT EXISTS ix_suscriptores_estado ON suscriptores(estado, confirmacion_enviada);
