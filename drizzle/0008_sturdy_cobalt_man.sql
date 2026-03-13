CREATE TABLE `prioridades` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`tearId` int NOT NULL,
	`referencia` varchar(255),
	`cliente` varchar(255),
	`cor` varchar(100),
	`ordem` int NOT NULL DEFAULT 1,
	`data` date NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `prioridades_id` PRIMARY KEY(`id`)
);
