CREATE TABLE `historicoDecisoes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`maquinaId` int NOT NULL,
	`tearNome` varchar(50) NOT NULL,
	`bocaAtribuida` int NOT NULL,
	`totalBocasMaquina` int NOT NULL,
	`referencia` varchar(255) NOT NULL,
	`largura` varchar(100),
	`cor` varchar(100),
	`corBorracha` varchar(100),
	`metros` int DEFAULT 0,
	`cliente` varchar(255),
	`tipoDecisao` enum('REPOSICAO','MONTAGEM') NOT NULL DEFAULT 'REPOSICAO',
	`foiSugestaoIA` boolean NOT NULL DEFAULT false,
	`usuarioAceitouSugestao` boolean DEFAULT false,
	`tearSugeridoPelaIA` varchar(50),
	`bocaSugeridaPelaIA` int,
	`producaoConcluida` boolean DEFAULT false,
	`tempoRealMinutos` int,
	`tempoEstimadoMinutos` int,
	`referenciasVizinhas` text,
	`larguraVizinhas` text,
	`coresVizinhas` text,
	`corBorrachaVizinhas` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `historicoDecisoes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `padroesAlocacao` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`referencia` varchar(255) NOT NULL,
	`maquinaId` int NOT NULL,
	`tearNome` varchar(50) NOT NULL,
	`scoreFrequencia` int NOT NULL DEFAULT 0,
	`scoreSucesso` int NOT NULL DEFAULT 0,
	`scoreAgrupamento` int NOT NULL DEFAULT 0,
	`scoreTotal` int NOT NULL DEFAULT 0,
	`larguraPreferida` varchar(100),
	`corBorrachaPreferida` varchar(100),
	`totalAlocacoes` int NOT NULL DEFAULT 0,
	`ultimaAlocacao` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `padroesAlocacao_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `regrasCompatibilidade` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`referencia1` varchar(255) NOT NULL,
	`referencia2` varchar(255) NOT NULL,
	`vezesJuntas` int NOT NULL DEFAULT 0,
	`scoreCompatibilidade` int NOT NULL DEFAULT 50,
	`maquinaIdPreferida` int,
	`larguraCompativel` boolean DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `regrasCompatibilidade_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `maquinas` ADD `deletedAt` timestamp;--> statement-breakpoint
ALTER TABLE `montagens` ADD `deletedAt` timestamp;--> statement-breakpoint
ALTER TABLE `ordensProducao` ADD `deletedAt` timestamp;--> statement-breakpoint
ALTER TABLE `prioridades` ADD `deletedAt` timestamp;--> statement-breakpoint
ALTER TABLE `produtos` ADD `deletedAt` timestamp;