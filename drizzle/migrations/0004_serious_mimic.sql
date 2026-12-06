CREATE TABLE IF NOT EXISTS "programacoes" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"op" varchar(255) NOT NULL,
	"cliente" varchar(255),
	"referencia" varchar(255),
	"largura" varchar(100),
	"cor" varchar(100),
	"corBorracha" varchar(100),
	"metros" integer DEFAULT 0,
	"tipoProducao" varchar(50) DEFAULT 'REPOSICAO' NOT NULL,
	"dataEntrada" timestamp,
	"dataEntrega" timestamp,
	"dataSaida" timestamp,
	"instrucoes" text,
	"maquinaId" integer NOT NULL,
	"tearNome" varchar(255),
	"tearSugerido" varchar(255),
	"aceitouSugestao" boolean DEFAULT true NOT NULL,
	"bocas" text,
	"motivo" text,
	"motivosDetalhados" text,
	"resumo" text,
	"ordemIds" text,
	"ordensCriadas" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "programacoes" ENABLE ROW LEVEL SECURITY;
