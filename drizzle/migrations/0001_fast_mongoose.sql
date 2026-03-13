CREATE TABLE "paradasMaquina" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"maquinaId" integer NOT NULL,
	"motivo" varchar(255) NOT NULL,
	"inicio" timestamp DEFAULT now() NOT NULL,
	"fim" timestamp,
	"observacoes" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
