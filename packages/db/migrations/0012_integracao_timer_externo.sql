CREATE TABLE `timer_completions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`minutes` integer NOT NULL,
	`date` text NOT NULL,
	`label` text,
	`exam_id` text,
	`subject_id` text,
	`topic_id` text,
	`cycle_item_id` text,
	`source` text DEFAULT 'external' NOT NULL,
	`idempotency_key` text,
	`status` text DEFAULT 'pendente' NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `timer_completions_user_status_exp_idx` ON `timer_completions` (`user_id`,`status`,`expires_at`);--> statement-breakpoint
CREATE INDEX `timer_completions_expires_idx` ON `timer_completions` (`expires_at`);--> statement-breakpoint
CREATE UNIQUE INDEX `timer_completions_user_idempotency_uidx` ON `timer_completions` (`user_id`,`idempotency_key`);--> statement-breakpoint
CREATE TABLE `timer_tokens` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`token_hash` text NOT NULL,
	`token_prefix` text NOT NULL,
	`last_used_at` integer,
	`created_at` integer NOT NULL,
	`revoked_at` integer,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `timer_tokens_token_hash_unique` ON `timer_tokens` (`token_hash`);--> statement-breakpoint
CREATE INDEX `timer_tokens_user_revoked_idx` ON `timer_tokens` (`user_id`,`revoked_at`);