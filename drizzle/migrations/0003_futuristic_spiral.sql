CREATE TABLE IF NOT EXISTS "operadoresMontagem" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"nome" varchar(255) NOT NULL,
	"ativo" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "registrosMontagem" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"maquinaId" integer NOT NULL,
	"operadorId" integer NOT NULL,
	"status" varchar(50) DEFAULT 'EM_ANDAMENTO' NOT NULL,
	"tempoDecorridoSegundos" integer DEFAULT 0 NOT NULL,
	"ultimoInicio" timestamp,
	"dataConclusao" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "passwordHash" varchar(255);