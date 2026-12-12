-- CreateTable
CREATE TABLE `OrderCounter` (
    `day` CHAR(8) NOT NULL,
    `last` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`day`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Continue each day from the highest number already used, so new orders never collide
-- with numbers made by the old global counter (T-yyyymmdd-NNNN).
INSERT INTO `OrderCounter` (`day`, `last`)
SELECT SUBSTRING(`number`, 3, 8), MAX(CAST(SUBSTRING(`number`, 12) AS UNSIGNED))
FROM `Order`
WHERE `number` REGEXP '^T-[0-9]{8}-[0-9]+$'
GROUP BY SUBSTRING(`number`, 3, 8);
