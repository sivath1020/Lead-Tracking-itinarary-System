CREATE TABLE `Itinerary` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(191) NOT NULL,
    `customer_name` VARCHAR(191) NOT NULL,
    `destination` VARCHAR(191) NOT NULL,
    `travel_date` VARCHAR(191) NULL,
    `days` JSON NOT NULL,
    `lead_id` VARCHAR(191) NULL,
    `owner_id` VARCHAR(191) NULL,
    `updated_at` DATETIME(3) NOT NULL,
    INDEX `Itinerary_lead_id_idx`(`lead_id`),
    INDEX `Itinerary_owner_id_idx`(`owner_id`),
    PRIMARY KEY (`id`),
    CONSTRAINT `Itinerary_lead_id_fkey` FOREIGN KEY (`lead_id`) REFERENCES `Lead`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT `Itinerary_owner_id_fkey` FOREIGN KEY (`owner_id`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
