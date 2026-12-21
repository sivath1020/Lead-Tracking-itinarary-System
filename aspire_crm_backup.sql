-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: aspire_crm
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `branch`
--

DROP TABLE IF EXISTS `branch`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `branch` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `branch_name` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`id`),
  UNIQUE KEY `Branch_branch_name_key` (`branch_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `branch`
--

LOCK TABLES `branch` WRITE;
/*!40000 ALTER TABLE `branch` DISABLE KEYS */;
INSERT INTO `branch` VALUES ('0029f98b-c5e1-42b0-8c3f-ba44e670d294','Salem',1),('0308989e-8518-4389-8949-411bf114d500','Erode',1),('3d89752c-caf1-4d22-b58f-a7270ebf2c37','Coimbatore',1),('6d867e96-1429-47fc-a3a5-bcfcf59b1fd8','Chennai',1),('a602a089-666b-40a5-94b2-73862efb2d29','Tiruppur',1);
/*!40000 ALTER TABLE `branch` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lead`
--

DROP TABLE IF EXISTS `lead`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lead` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `lead_number` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_name` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `whatsapp` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `destination` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `departure_city` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `customer_location` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `travel_date` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `adults` int DEFAULT NULL,
  `children` int DEFAULT NULL,
  `child_ages` json DEFAULT NULL,
  `group_type` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `lead_source` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `campaign_name` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `priority` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'NOT_STARTED',
  `next_followup_date` datetime(3) DEFAULT NULL,
  `next_followup_time` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `branch_id` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `team_leader_id` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `employee_id` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_by` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `Lead_lead_number_key` (`lead_number`),
  KEY `Lead_branch_id_fkey` (`branch_id`),
  KEY `Lead_team_leader_id_fkey` (`team_leader_id`),
  KEY `Lead_employee_id_fkey` (`employee_id`),
  KEY `Lead_created_by_fkey` (`created_by`),
  CONSTRAINT `Lead_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branch` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `Lead_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `user` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `Lead_employee_id_fkey` FOREIGN KEY (`employee_id`) REFERENCES `user` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `Lead_team_leader_id_fkey` FOREIGN KEY (`team_leader_id`) REFERENCES `user` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lead`
--

LOCK TABLES `lead` WRITE;
/*!40000 ALTER TABLE `lead` DISABLE KEYS */;
INSERT INTO `lead` VALUES ('42887107-d30d-4a65-ae66-a03fb62e22d7','AH-26-09-002','Karthi','0123456789',NULL,NULL,NULL,NULL,NULL,NULL,2,0,'[]',NULL,NULL,NULL,'MEDIUM','NOT_STARTED',NULL,NULL,'3d89752c-caf1-4d22-b58f-a7270ebf2c37','3f659dd1-3b0e-4816-823b-a43dd09e301b',NULL,'42a50ac3-dc9d-4d01-86e4-da553c38248a','2026-09-11 12:17:23.573','2026-09-11 12:17:44.100'),('e5582618-02ff-402f-901a-2e4e6858b25a','AH-26-09-001','naveen','0123654789',NULL,NULL,NULL,NULL,NULL,NULL,2,0,'[]',NULL,NULL,NULL,'MEDIUM','NOT_STARTED',NULL,NULL,'3d89752c-caf1-4d22-b58f-a7270ebf2c37',NULL,'3a97d8a3-51a4-4bfe-8c84-f069a61cdd20','42a50ac3-dc9d-4d01-86e4-da553c38248a','2026-09-11 01:25:15.544','2026-09-11 01:25:15.544');
/*!40000 ALTER TABLE `lead` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `leadactivity`
--

DROP TABLE IF EXISTS `leadactivity`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `leadactivity` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `lead_id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `action` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `old_value` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `new_value` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `LeadActivity_lead_id_fkey` (`lead_id`),
  KEY `LeadActivity_user_id_fkey` (`user_id`),
  CONSTRAINT `LeadActivity_lead_id_fkey` FOREIGN KEY (`lead_id`) REFERENCES `lead` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `LeadActivity_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `leadactivity`
--

LOCK TABLES `leadactivity` WRITE;
/*!40000 ALTER TABLE `leadactivity` DISABLE KEYS */;
INSERT INTO `leadactivity` VALUES ('7c01d798-7d35-42ec-8834-0af4f8378611','e5582618-02ff-402f-901a-2e4e6858b25a','42a50ac3-dc9d-4d01-86e4-da553c38248a','LEAD_CREATED',NULL,'Lead created by Admin','2026-09-11 01:25:15.577'),('d347bae9-4d42-4cd1-8ba2-1b731e6d05d9','42887107-d30d-4a65-ae66-a03fb62e22d7','42a50ac3-dc9d-4d01-86e4-da553c38248a','TEAM_LEADER_CHANGED','Unassigned','Rojabanu','2026-09-11 12:17:44.124'),('f24c546a-fa18-4aab-a2c6-bbaa66120e4c','42887107-d30d-4a65-ae66-a03fb62e22d7','42a50ac3-dc9d-4d01-86e4-da553c38248a','LEAD_CREATED',NULL,'Lead created by Admin','2026-09-11 12:17:23.649');
/*!40000 ALTER TABLE `leadactivity` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `leadremark`
--

DROP TABLE IF EXISTS `leadremark`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `leadremark` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `lead_id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `remark` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_by` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `next_followup_date` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `next_followup_time` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `followup_status` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `followup_type` enum('CALL','WHATSAPP') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `plans_sent` tinyint(1) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `LeadRemark_lead_id_fkey` (`lead_id`),
  KEY `LeadRemark_created_by_fkey` (`created_by`),
  CONSTRAINT `LeadRemark_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `user` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `LeadRemark_lead_id_fkey` FOREIGN KEY (`lead_id`) REFERENCES `lead` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `leadremark`
--

LOCK TABLES `leadremark` WRITE;
/*!40000 ALTER TABLE `leadremark` DISABLE KEYS */;
/*!40000 ALTER TABLE `leadremark` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notification`
--

DROP TABLE IF EXISTS `notification`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notification` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `user_id` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `employee_id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `source` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'TASK_MANAGEMENT',
  `event_type` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `external_task_id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `message` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `task_status` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `due_date` datetime(3) DEFAULT NULL,
  `is_read` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` datetime(3) NOT NULL,
  `lead_id` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `Notification_external_task_id_event_type_key` (`external_task_id`,`event_type`),
  KEY `Notification_user_id_fkey` (`user_id`),
  KEY `Notification_lead_id_fkey` (`lead_id`),
  CONSTRAINT `Notification_lead_id_fkey` FOREIGN KEY (`lead_id`) REFERENCES `lead` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `Notification_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `user` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notification`
--

LOCK TABLES `notification` WRITE;
/*!40000 ALTER TABLE `notification` DISABLE KEYS */;
/*!40000 ALTER TABLE `notification` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user`
--

DROP TABLE IF EXISTS `user`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user` (
  `id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `employee_id` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `phone` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `branch_id` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `team_leader_id` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `User_employee_id_key` (`employee_id`),
  UNIQUE KEY `User_email_key` (`email`),
  KEY `User_branch_id_fkey` (`branch_id`),
  KEY `User_team_leader_id_fkey` (`team_leader_id`),
  CONSTRAINT `User_branch_id_fkey` FOREIGN KEY (`branch_id`) REFERENCES `branch` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `User_team_leader_id_fkey` FOREIGN KEY (`team_leader_id`) REFERENCES `user` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user`
--

LOCK TABLES `user` WRITE;
/*!40000 ALTER TABLE `user` DISABLE KEYS */;
INSERT INTO `user` VALUES ('3a97d8a3-51a4-4bfe-8c84-f069a61cdd20','vaspireuser03','Hemalatha',NULL,'','$2b$10$MmIvAU9nsDaalYgLSQuqFebn4KqFRsf8gItA0JMZtmvjGfKTdDyKG','EMPLOYEE','3d89752c-caf1-4d22-b58f-a7270ebf2c37','3f659dd1-3b0e-4816-823b-a43dd09e301b',1,'2026-09-10 07:19:57.374'),('3f659dd1-3b0e-4816-823b-a43dd09e301b','vaspireuser06','Rojabanu',NULL,'','$2b$10$9fi65u285HbrkBXBeGw5N.GhCC6kUdD2OJ1H9QwJadOB9SEiqOITG','TEAM_LEADER','3d89752c-caf1-4d22-b58f-a7270ebf2c37',NULL,1,'2026-09-10 07:18:04.465'),('42a50ac3-dc9d-4d01-86e4-da553c38248a','admin','Admin','admin@aspirecrm.test','0000000000','$2b$10$PgxI/ehKhy42Obss1GxMResULvXDnzB3gPfMdFo7gEEwOn8NWwrui','ADMIN',NULL,NULL,1,'2026-08-27 05:49:29.235'),('4595077e-6bc7-4cf8-bf55-8f7a99ad01f4','Subad','Sub Admin',NULL,'','$2b$10$6d0iZQntSqhVhR.fOqF4bu5B.ldNBMtfmi6LtvzEiHqLQPpWjqDp.','SUB_ADMIN',NULL,NULL,1,'2026-09-10 07:12:32.379'),('68e6ca5c-23c2-4e04-b615-5dd095e2ef97','AH','Vivek',NULL,'','$2b$10$FPIaPZiCPaXGiFya6iTq/.C0n71jK1fdMLO9x5TPN9zMlwN17gCf2','MANAGER','3d89752c-caf1-4d22-b58f-a7270ebf2c37',NULL,1,'2026-09-03 01:41:39.161'),('83a29d2f-588c-4426-82e3-ec89520cfd6c','vaspireuser02','Abirami',NULL,'','$2b$10$qk.fcplv8/ju5Pjikm1DN.nXLFi04/wQwpEpKjBLvdEukYAmi1D2O','EMPLOYEE','3d89752c-caf1-4d22-b58f-a7270ebf2c37','3f659dd1-3b0e-4816-823b-a43dd09e301b',1,'2026-09-10 07:20:28.440'),('84156220-e3c7-4077-8a0e-45ad04664eab','vaspireuser01 ','Samuqtha',NULL,'','$2b$10$uYUZfCKNOkGpoy3DYqlifOlBEbObA9TdVX2M7dNsxf9ql84KioBiC','EMPLOYEE','3d89752c-caf1-4d22-b58f-a7270ebf2c37','3f659dd1-3b0e-4816-823b-a43dd09e301b',1,'2026-09-10 07:21:02.544'),('9700f12e-467e-4aee-9abc-20f867c2d93d','vaspireuser04','Harivarshini',NULL,'','$2b$10$hi3YftCa/NbDR3BxyAe.veiukaYaW9oaw1W4leClQc/8eQJfXuAiG','EMPLOYEE','3d89752c-caf1-4d22-b58f-a7270ebf2c37','3f659dd1-3b0e-4816-823b-a43dd09e301b',1,'2026-09-10 07:19:12.326'),('dcfdec4f-cf64-41f5-b826-738c83a54afb','vaspireuser05','Prabhu',NULL,'','$2b$10$MR.VpINlqlDfH/lXysga9ulsSgkAVRT8uAQ14YdVyqzakf6mLgYWC','EMPLOYEE','3d89752c-caf1-4d22-b58f-a7270ebf2c37','3f659dd1-3b0e-4816-823b-a43dd09e301b',1,'2026-09-10 07:18:34.682');
/*!40000 ALTER TABLE `user` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-09-12 12:56:17
