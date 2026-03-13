ALTER TABLE `historicoDecisoes` ADD `foiEdicaoManual` boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE `historicoDecisoes` ADD `tipoEdicao` varchar(50);--> statement-breakpoint
ALTER TABLE `maquinas` ADD `tipo` varchar(50) DEFAULT 'CHINESA';--> statement-breakpoint
ALTER TABLE `maquinas` ADD `bocas` int DEFAULT 8;--> statement-breakpoint
ALTER TABLE `maquinas` ADD `larguraMaxima` int DEFAULT 55;--> statement-breakpoint
ALTER TABLE `maquinas` ADD `alimentador` varchar(10) DEFAULT 'COM';--> statement-breakpoint
ALTER TABLE `maquinas` ADD `velocidadeMedia` int DEFAULT 25;--> statement-breakpoint
ALTER TABLE `maquinas` ADD `produtosCompativeis` text;