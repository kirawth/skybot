CREATE TABLE `afk` (
	`guild_id` text NOT NULL,
	`user_id` text NOT NULL,
	`status` text NOT NULL,
	`since` integer NOT NULL,
	PRIMARY KEY(`guild_id`, `user_id`)
);
--> statement-breakpoint
CREATE TABLE `autoroles` (
	`guild_id` text NOT NULL,
	`role_id` text NOT NULL,
	PRIMARY KEY(`guild_id`, `role_id`)
);
--> statement-breakpoint
CREATE TABLE `cases` (
	`id` integer PRIMARY KEY NOT NULL,
	`guild_id` text NOT NULL,
	`number` integer NOT NULL,
	`type` text NOT NULL,
	`target_id` text NOT NULL,
	`moderator_id` text NOT NULL,
	`reason` text,
	`created_at` integer NOT NULL,
	`expires_at` integer,
	`removed_at` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cases_guild_number` ON `cases` (`guild_id`,`number`);--> statement-breakpoint
CREATE INDEX `cases_guild_target` ON `cases` (`guild_id`,`target_id`);--> statement-breakpoint
CREATE TABLE `log_settings` (
	`guild_id` text PRIMARY KEY NOT NULL,
	`channel_id` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `pending_members` (
	`guild_id` text NOT NULL,
	`user_id` text NOT NULL,
	PRIMARY KEY(`guild_id`, `user_id`)
);
--> statement-breakpoint
CREATE TABLE `reminders` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_id` text NOT NULL,
	`channel_id` text NOT NULL,
	`text` text NOT NULL,
	`created_at` integer NOT NULL,
	`due_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `reminders_due` ON `reminders` (`due_at`);--> statement-breakpoint
CREATE INDEX `reminders_user` ON `reminders` (`user_id`);--> statement-breakpoint
CREATE TABLE `ticket_settings` (
	`guild_id` text PRIMARY KEY NOT NULL,
	`category_id` text NOT NULL,
	`staff_role_id` text NOT NULL,
	`transcript_channel_id` text
);
--> statement-breakpoint
CREATE TABLE `tickets` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`guild_id` text NOT NULL,
	`opener_id` text NOT NULL,
	`channel_id` text,
	`opened_at` integer NOT NULL,
	`closed_at` integer
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tickets_channelId_unique` ON `tickets` (`channel_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `tickets_one_open_per_member` ON `tickets` (`guild_id`,`opener_id`) WHERE "tickets"."closed_at" is null;--> statement-breakpoint
CREATE TABLE `welcome_settings` (
	`guild_id` text PRIMARY KEY NOT NULL,
	`channel_id` text NOT NULL,
	`message` text NOT NULL
);
