-- CreateTable
CREATE TABLE `PageVisit` (
    `locale` VARCHAR(5) NOT NULL,
    `path` VARCHAR(80) NOT NULL,
    `day` DATE NOT NULL,
    `hits` INTEGER NOT NULL DEFAULT 0,

    INDEX `PageVisit_day_idx`(`day`),
    PRIMARY KEY (`locale`, `path`, `day`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Move the old counters (AdminSetting key `visit:<locale>:<path>:<yyyy-mm-dd>`).
INSERT INTO `PageVisit` (`locale`, `path`, `day`, `hits`)
SELECT
    SUBSTRING_INDEX(SUBSTRING_INDEX(`key`, ':', 2), ':', -1),
    SUBSTRING_INDEX(SUBSTRING_INDEX(`key`, ':', 3), ':', -1),
    STR_TO_DATE(SUBSTRING_INDEX(`key`, ':', -1), '%Y-%m-%d'),
    CAST(`value` AS UNSIGNED)
FROM `AdminSetting`
WHERE `key` REGEXP '^visit:[a-z]{2}:/[^:]*:[0-9]{4}-[0-9]{2}-[0-9]{2}$'
  AND `value` REGEXP '^[0-9]+$'
ON DUPLICATE KEY UPDATE `hits` = `PageVisit`.`hits` + VALUES(`hits`);

DELETE FROM `AdminSetting` WHERE `key` LIKE 'visit:%';
