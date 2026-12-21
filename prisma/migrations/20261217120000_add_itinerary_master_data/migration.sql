CREATE TABLE `ItineraryMasterEntry` (
    `id` VARCHAR(191) NOT NULL,
    `kind` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `locationId` VARCHAR(191) NULL,
    `description` TEXT NOT NULL,
    `seasonalPrice` DOUBLE NULL,
    `offSeasonPrice` DOUBLE NULL,
    INDEX `ItineraryMasterEntry_kind_name_idx`(`kind`, `name`),
    INDEX `ItineraryMasterEntry_locationId_idx`(`locationId`),
    PRIMARY KEY (`id`),
    CONSTRAINT `ItineraryMasterEntry_locationId_fkey` FOREIGN KEY (`locationId`) REFERENCES `ItineraryMasterEntry`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `ItineraryMasterEntry` (`id`, `kind`, `name`, `locationId`, `description`, `seasonalPrice`, `offSeasonPrice`) VALUES
('demo-location-ooty', 'LOCATION', 'Ooty', NULL, 'Spend the day exploring Ooty.', NULL, NULL),
('demo-location-munnar', 'LOCATION', 'Munnar', NULL, 'Explore the tea country around Munnar.', NULL, NULL);

INSERT INTO `ItineraryMasterEntry` (`id`, `kind`, `name`, `locationId`, `description`, `seasonalPrice`, `offSeasonPrice`) VALUES
('demo-sight-ooty-lake', 'SIGHTSEEING', 'Ooty Lake', 'demo-location-ooty', 'Visit Ooty Lake for a lakeside walk.', NULL, NULL),
('demo-sight-ooty-garden', 'SIGHTSEEING', 'Botanical Garden', 'demo-location-ooty', 'Walk through the Botanical Garden and allow time for photos.', NULL, NULL),
('demo-sight-munnar-tea', 'SIGHTSEEING', 'Tea Museum', 'demo-location-munnar', 'Visit the Tea Museum to learn how local tea is made.', NULL, NULL),
('demo-transport-ooty', 'TRANSPORT', 'Sample Private Sedan', 'demo-location-ooty', 'Travel around Ooty in a private sedan.', 4200, 3300),
('demo-transport-munnar', 'TRANSPORT', 'Sample Hill Transfer SUV', 'demo-location-munnar', 'Transfer by private SUV to Munnar.', 6200, 4800),
('demo-hotel-ooty', 'HOTEL', 'Sample Pine Valley Hostel', 'demo-location-ooty', 'Check in at Sample Pine Valley Hostel.', 2800, 1900),
('demo-hotel-munnar', 'HOTEL', 'Sample Tea Ridge Hotel', 'demo-location-munnar', 'Check in at Sample Tea Ridge Hotel.', 5400, 3650);
