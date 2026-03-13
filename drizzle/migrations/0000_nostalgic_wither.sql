CREATE TABLE "historicoDecisoes" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"maquinaId" integer NOT NULL,
	"tearNome" varchar(50) NOT NULL,
	"bocaAtribuida" integer NOT NULL,
	"totalBocasMaquina" integer NOT NULL,
	"referencia" varchar(255) NOT NULL,
	"largura" varchar(100),
	"cor" varchar(100),
	"corBorracha" varchar(100),
	"metros" integer DEFAULT 0,
	"cliente" varchar(255),
	"tipoDecisao" varchar(50) DEFAULT 'REPOSICAO' NOT NULL,
	"foiSugestaoIA" boolean DEFAULT false NOT NULL,
	"usuarioAceitouSugestao" boolean DEFAULT false,
	"tearSugeridoPelaIA" varchar(50),
	"bocaSugeridaPelaIA" integer,
	"foiEdicaoManual" boolean DEFAULT false,
	"tipoEdicao" varchar(50),
	"producaoConcluida" boolean DEFAULT false,
	"tempoRealMinutos" integer,
	"tempoEstimadoMinutos" integer,
	"referenciasVizinhas" text,
	"larguraVizinhas" text,
	"coresVizinhas" text,
	"corBorrachaVizinhas" text,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "maquinas" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"nome" varchar(255) NOT NULL,
	"descricao" text,
	"tipo" varchar(50) DEFAULT 'TEAR',
	"bocas" integer DEFAULT 8,
	"larguraMaxima" integer DEFAULT 55,
	"alimentador" varchar(10) DEFAULT 'COM',
	"velocidadeMedia" integer DEFAULT 25,
	"produtosCompativeis" text,
	"ativa" boolean DEFAULT true NOT NULL,
	"deletedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "montagens" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"maquinaId" integer NOT NULL,
	"op" varchar(255) NOT NULL,
	"boca" integer,
	"cliente" varchar(255),
	"referencia" varchar(255),
	"largura" varchar(50),
	"cor" varchar(100),
	"metros" varchar(50),
	"entrada" timestamp,
	"saida" timestamp,
	"entrega" timestamp,
	"status" varchar(50) DEFAULT 'AGUARDANDO' NOT NULL,
	"prioridade" varchar(10) DEFAULT '4°' NOT NULL,
	"anotacoes" text,
	"ativo" boolean DEFAULT true NOT NULL,
	"deletedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ordensProducao" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"maquinaId" integer NOT NULL,
	"op" varchar(255) NOT NULL,
	"boca" integer,
	"bocasUtilizadas" integer DEFAULT 1,
	"cliente" varchar(255),
	"referencia" varchar(255),
	"largura" varchar(100),
	"cor" varchar(100),
	"corBorracha" varchar(100),
	"metros" integer DEFAULT 0,
	"metrosPorHora" integer DEFAULT 16,
	"dataEntrada" timestamp,
	"dataSaida" timestamp,
	"dataEntrega" timestamp,
	"status" varchar(50) DEFAULT 'AGUARDANDO' NOT NULL,
	"tipoProducao" varchar(50) DEFAULT 'REPOSICAO' NOT NULL,
	"sequencia" integer DEFAULT 0,
	"observacoes" text,
	"instrucoesProgramacao" text,
	"deletedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "padroesAlocacao" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"referencia" varchar(255) NOT NULL,
	"maquinaId" integer NOT NULL,
	"tearNome" varchar(50) NOT NULL,
	"scoreFrequencia" integer DEFAULT 0 NOT NULL,
	"scoreSucesso" integer DEFAULT 0 NOT NULL,
	"scoreAgrupamento" integer DEFAULT 0 NOT NULL,
	"scoreTotal" integer DEFAULT 0 NOT NULL,
	"larguraPreferida" varchar(100),
	"corBorrachaPreferida" varchar(100),
	"totalAlocacoes" integer DEFAULT 0 NOT NULL,
	"ultimaAlocacao" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "planilhasWord" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"tipo" varchar(50) NOT NULL,
	"nomeArquivo" varchar(255) NOT NULL,
	"urlArquivo" text NOT NULL,
	"dataGeracao" timestamp DEFAULT now() NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "prioridades" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"tearId" integer NOT NULL,
	"referencia" varchar(255),
	"cliente" varchar(255),
	"cor" varchar(100),
	"observacoes" text,
	"ordem" integer DEFAULT 1 NOT NULL,
	"status" varchar(50) DEFAULT 'prioridade' NOT NULL,
	"data" timestamp NOT NULL,
	"deletedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "produtos" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"referencia" varchar(255) NOT NULL,
	"nome" varchar(255) NOT NULL,
	"metrosPorHora" varchar(50) NOT NULL,
	"largura" varchar(100),
	"cor" varchar(100),
	"corBorracha" varchar(100),
	"descricao" text,
	"ativo" boolean DEFAULT true NOT NULL,
	"deletedAt" timestamp,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "regrasCompatibilidade" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"referencia1" varchar(255) NOT NULL,
	"referencia2" varchar(255) NOT NULL,
	"vezesJuntas" integer DEFAULT 0 NOT NULL,
	"scoreCompatibilidade" integer DEFAULT 50 NOT NULL,
	"maquinaIdPreferida" integer,
	"larguraCompativel" boolean DEFAULT true,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"openId" varchar(64) NOT NULL,
	"name" text,
	"email" varchar(320),
	"loginMethod" varchar(64),
	"role" varchar(20) DEFAULT 'user' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	"lastSignedIn" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_openId_unique" UNIQUE("openId")
);
