CREATE TABLE `planilhasWord` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`tipo` enum('montagens','relatorio','prioridades') NOT NULL,
	`nomeArquivo` varchar(255) NOT NULL,
	`urlArquivo` text NOT NULL,
	`dataGeracao` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `planilhasWord_id` PRIMARY KEY(`id`)
);
