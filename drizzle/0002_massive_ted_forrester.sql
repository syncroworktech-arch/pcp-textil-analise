CREATE TABLE `produtos` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`referencia` varchar(255) NOT NULL,
	`nome` varchar(255) NOT NULL,
	`metrosPorHora` decimal(10,2) NOT NULL,
	`largura` varchar(100),
	`cor` varchar(100),
	`descricao` text,
	`ativo` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `produtos_id` PRIMARY KEY(`id`)
);
