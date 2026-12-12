-- Contador anónimo de pasos de las visitas a la web (sin IP ni identificadores).
CREATE TABLE "EventoWeb" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tipo" TEXT NOT NULL,
    "origen" TEXT NOT NULL,
    "dispositivo" TEXT NOT NULL,

    CONSTRAINT "EventoWeb_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "EventoWeb_createdAt_tipo_idx" ON "EventoWeb"("createdAt", "tipo");
