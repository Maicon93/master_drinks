CREATE TABLE `clients` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`document` text,
	`address` text,
	`city` text,
	`state` text,
	`representative_name` text,
	`representative_document` text,
	`phone` text,
	`email` text,
	`notes` text,
	`is_sample` integer DEFAULT false NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `events` ADD `client_id` text REFERENCES clients(id) ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE `events` ADD `drinks` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `events` ADD `bartender_count` integer;--> statement-breakpoint
ALTER TABLE `events` ADD `waiter_count` integer;--> statement-breakpoint
ALTER TABLE `events` ADD `has_draft_beer` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `events` ADD `payment_terms` text;--> statement-breakpoint
CREATE INDEX `events_client_index` ON `events` (`client_id`);--> statement-breakpoint
-- Whoever was responsible for the existing events becomes a client. Events with exactly the same name, contact and
-- document share one, whose id is the id of the first of those events.
INSERT INTO `clients` (`id`, `kind`, `name`, `document`, `phone`, `email`, `notes`, `is_sample`, `created_at`, `updated_at`)
SELECT
	min(`id`),
	CASE WHEN length(`client_document`) = 14 THEN 'company' ELSE 'person' END,
	coalesce(`client_name`, 'Cliente de ' || `title`),
	`client_document`,
	CASE WHEN `contact_kind` = 'phone' THEN `digits` END,
	CASE WHEN `contact_kind` = 'email' THEN `client_contact` END,
	CASE WHEN `contact_kind` = 'other' THEN 'Contato: ' || `client_contact` END,
	min(`is_sample`),
	min(`created_at`),
	max(`updated_at`)
FROM (
	SELECT *, CASE
		WHEN `client_contact` IS NULL THEN NULL
		WHEN `digits` NOT GLOB '*[^0-9]*' AND length(`digits`) BETWEEN 10 AND 15 THEN 'phone'
		WHEN `client_contact` LIKE '_%@_%._%' AND `client_contact` NOT GLOB '*[ ,;/()]*' THEN 'email'
		ELSE 'other'
	END AS `contact_kind`
	FROM (
		SELECT *, replace(replace(replace(replace(replace(replace(`client_contact`, ' ', ''), '(', ''), ')', ''), '-', ''), '.', ''), '+', '') AS `digits`
		FROM `events`
		WHERE `client_name` IS NOT NULL OR `client_contact` IS NOT NULL OR `client_document` IS NOT NULL
	)
)
GROUP BY `client_name`, `client_contact`, `client_document`;--> statement-breakpoint
UPDATE `events` SET `client_id` = (
	SELECT min(`same`.`id`) FROM `events` AS `same`
	WHERE `same`.`client_name` IS `events`.`client_name`
		AND `same`.`client_contact` IS `events`.`client_contact`
		AND `same`.`client_document` IS `events`.`client_document`
)
WHERE `client_name` IS NOT NULL OR `client_contact` IS NOT NULL OR `client_document` IS NOT NULL;
