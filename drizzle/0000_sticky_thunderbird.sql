CREATE TABLE `consents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`termsVersion` varchar(20) NOT NULL,
	`privacyVersion` varchar(20) NOT NULL,
	`acceptedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `consents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`hostUserId` int NOT NULL,
	`title` varchar(200) NOT NULL,
	`description` text,
	`category` varchar(50),
	`startsAt` bigint NOT NULL,
	`endsAt` bigint NOT NULL,
	`locationName` varchar(200),
	`locationUrl` text,
	`capacity` int NOT NULL,
	`pricePrepaid` int NOT NULL,
	`priceOnsite` int NOT NULL,
	`onsitePaymentMethods` text,
	`cancelPolicyTemplateId` int,
	`cancelPolicyText` text,
	`rulesText` text,
	`visibility` enum('public','unlisted') NOT NULL DEFAULT 'public',
	`status` enum('draft','published','canceled') NOT NULL DEFAULT 'draft',
	`imageUrl` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `line_accounts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`lineUserId` varchar(64) NOT NULL,
	`isOptIn` int NOT NULL DEFAULT 1,
	`linkedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `line_accounts_id` PRIMARY KEY(`id`),
	CONSTRAINT `line_accounts_lineUserId_unique` UNIQUE(`lineUserId`)
);
--> statement-breakpoint
CREATE TABLE `line_notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ticketId` int NOT NULL,
	`notificationType` enum('reservation_complete','day_before','two_hours_before','thirty_minutes_before','after_event') NOT NULL,
	`sentAt` timestamp NOT NULL DEFAULT (now()),
	`status` enum('sent','failed') NOT NULL DEFAULT 'sent',
	CONSTRAINT `line_notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `onsite_payments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ticketId` int NOT NULL,
	`method` varchar(20) NOT NULL,
	`amount` int NOT NULL,
	`paidAt` bigint NOT NULL,
	`recordedBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `onsite_payments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ticketId` int NOT NULL,
	`provider` varchar(20) NOT NULL DEFAULT 'stripe',
	`providerPaymentIntentId` varchar(200),
	`providerSessionId` varchar(200),
	`amount` int NOT NULL,
	`status` enum('pending','paid','failed','refunded') NOT NULL DEFAULT 'pending',
	`paidAt` bigint,
	`refundedAt` bigint,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `orders_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `tickets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`eventId` int NOT NULL,
	`userId` int NOT NULL,
	`qrCode` varchar(64) NOT NULL,
	`paymentMode` enum('prepaid','onsite') NOT NULL,
	`status` enum('reserved','paid','canceled','refunded','attended','no_show') NOT NULL DEFAULT 'reserved',
	`guestName` varchar(100),
	`guestContact` varchar(200),
	`checkedInAt` bigint,
	`canceledAt` bigint,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `tickets_id` PRIMARY KEY(`id`),
	CONSTRAINT `tickets_qrCode_unique` UNIQUE(`qrCode`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`openId` varchar(64) NOT NULL,
	`name` text,
	`displayName` varchar(100),
	`email` varchar(320),
	`phone` varchar(20),
	`loginMethod` varchar(64),
	`role` enum('participant','host','admin') NOT NULL DEFAULT 'participant',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastSignedIn` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_openId_unique` UNIQUE(`openId`)
);
