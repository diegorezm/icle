CREATE INDEX `cycle_items_user_active_idx` ON `cycle_items` (`user_id`) WHERE "cycle_items"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX `cycle_items_deleted_at_idx` ON `cycle_items` (`deleted_at`) WHERE "cycle_items"."deleted_at" is not null;--> statement-breakpoint
CREATE INDEX `exams_user_active_idx` ON `exams` (`user_id`) WHERE "exams"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX `exams_deleted_at_idx` ON `exams` (`deleted_at`) WHERE "exams"."deleted_at" is not null;--> statement-breakpoint
CREATE INDEX `mock_exams_user_active_idx` ON `mock_exams` (`user_id`) WHERE "mock_exams"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX `mock_exams_deleted_at_idx` ON `mock_exams` (`deleted_at`) WHERE "mock_exams"."deleted_at" is not null;--> statement-breakpoint
CREATE INDEX `reviews_user_active_idx` ON `reviews` (`user_id`) WHERE "reviews"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX `reviews_deleted_at_idx` ON `reviews` (`deleted_at`) WHERE "reviews"."deleted_at" is not null;--> statement-breakpoint
CREATE INDEX `reviews_active_due_idx` ON `reviews` (`user_id`,`exam_id`,`due_date`) WHERE "reviews"."deleted_at" is null and "reviews"."completed_by_session_id" is null;--> statement-breakpoint
CREATE INDEX `schedule_blocks_user_active_idx` ON `schedule_blocks` (`user_id`) WHERE "schedule_blocks"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX `schedule_blocks_deleted_at_idx` ON `schedule_blocks` (`deleted_at`) WHERE "schedule_blocks"."deleted_at" is not null;--> statement-breakpoint
CREATE INDEX `study_sessions_user_active_idx` ON `study_sessions` (`user_id`) WHERE "study_sessions"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX `study_sessions_deleted_at_idx` ON `study_sessions` (`deleted_at`) WHERE "study_sessions"."deleted_at" is not null;--> statement-breakpoint
CREATE INDEX `subjects_user_active_idx` ON `subjects` (`user_id`) WHERE "subjects"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX `subjects_deleted_at_idx` ON `subjects` (`deleted_at`) WHERE "subjects"."deleted_at" is not null;--> statement-breakpoint
CREATE INDEX `topics_user_active_idx` ON `topics` (`user_id`) WHERE "topics"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX `topics_deleted_at_idx` ON `topics` (`deleted_at`) WHERE "topics"."deleted_at" is not null;--> statement-breakpoint
CREATE INDEX `week_targets_user_active_idx` ON `week_targets` (`user_id`) WHERE "week_targets"."deleted_at" is null;--> statement-breakpoint
CREATE INDEX `week_targets_deleted_at_idx` ON `week_targets` (`deleted_at`) WHERE "week_targets"."deleted_at" is not null;