-- AlterTable
ALTER TABLE `Itinerary`
    ADD COLUMN `advisor_id` VARCHAR(191) NULL,
    ADD COLUMN `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `customer_details` JSON NULL,
    ADD COLUMN `package_info` JSON NULL,
    ADD COLUMN `page_mode` VARCHAR(191) NOT NULL DEFAULT 'AUTO',
    ADD COLUMN `pricing_details` JSON NULL,
    ADD COLUMN `status` VARCHAR(191) NOT NULL DEFAULT 'DRAFT',
    ADD COLUMN `terms_info` JSON NULL,
    ADD COLUMN `transport_details` JSON NULL,
    ADD COLUMN `trip_details` JSON NULL,
    ADD COLUMN `welcome_message` TEXT NULL;

-- CreateIndex
CREATE INDEX `Itinerary_advisor_id_idx` ON `Itinerary`(`advisor_id`);

-- AddForeignKey
ALTER TABLE `Itinerary` ADD CONSTRAINT `Itinerary_advisor_id_fkey` FOREIGN KEY (`advisor_id`) REFERENCES `User`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
