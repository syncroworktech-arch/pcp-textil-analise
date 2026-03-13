ALTER TABLE `ordensProducao` ADD `bocasUtilizadas` int DEFAULT 1;--> statement-breakpoint
ALTER TABLE `ordensProducao` ADD `metros` int DEFAULT 0;--> statement-breakpoint
ALTER TABLE `ordensProducao` ADD `metrosPorHora` int DEFAULT 16;--> statement-breakpoint
ALTER TABLE `ordensProducao` ADD `tipoProducao` enum('REPOSICAO','MONTAGEM') DEFAULT 'REPOSICAO' NOT NULL;--> statement-breakpoint
ALTER TABLE `ordensProducao` ADD `observacoes` text;