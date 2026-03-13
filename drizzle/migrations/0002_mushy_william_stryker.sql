CREATE TABLE "perfilEmpresa" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" integer NOT NULL,
	"nomeEmpresa" varchar(255),
	"descricao" text,
	"fotoPerfil" text,
	"capaFundo" text,
	"metaProdutividadeDiaria" integer DEFAULT 100,
	"horarioFuncionamento" varchar(255),
	"setorAtuacao" varchar(255),
	"telefone" varchar(50),
	"emailContato" varchar(320),
	"endereco" text,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	"updatedAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "perfilEmpresa_userId_unique" UNIQUE("userId")
);
