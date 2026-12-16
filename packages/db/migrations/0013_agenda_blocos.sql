CREATE TABLE `schedule_blocks` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	`version` integer NOT NULL,
	`exam_id` text NOT NULL,
	`date` text NOT NULL,
	`start_minute` integer NOT NULL,
	`duration_minutes` integer NOT NULL,
	`kind` text NOT NULL,
	`subject_id` text,
	`topic_id` text,
	`cycle_item_id` text,
	`title` text,
	`note` text,
	`completed_by_session_id` text,
	FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `schedule_blocks_user_version_idx` ON `schedule_blocks` (`user_id`,`version`);--> statement-breakpoint
CREATE INDEX `schedule_blocks_user_exam_date_idx` ON `schedule_blocks` (`user_id`,`exam_id`,`date`);