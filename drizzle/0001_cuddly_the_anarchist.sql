CREATE TABLE `maquinas` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`nome` varchar(255) NOT NULL,
	`descricao` text,
	`ativa` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `maquinas_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `ordensProducao` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`maquinaId` int NOT NULL,
	`op` varchar(255) NOT NULL,
	`boca` int,
	`cliente` varchar(255),
	`referencia` varchar(255),
	`largura` varchar(100),
	`cor` varchar(100),
	`corBorracha` varchar(100),
	`dataEntrada` timestamp,
	`dataSaida` timestamp,
	`dataEntrega` timestamp,
	`status` enum('EM PRODUÇÃO','AGUARDANDO','CONCLUÍDO','CANCELADA') NOT NULL DEFAULT 'AGUARDANDO',
	`sequencia` int DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `ordensProducao_id` PRIMARY KEY(`id`)
);
