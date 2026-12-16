-- Additive school-management records. Existing data is not modified or removed.
CREATE TABLE `parent_feedback` (
  `id` CHAR(36) NOT NULL,
  `schoolId` CHAR(36) NOT NULL,
  `parentId` CHAR(36) NOT NULL,
  `teacherId` CHAR(36) NULL,
  `subject` VARCHAR(160) NOT NULL,
  `message` TEXT NOT NULL,
  `status` ENUM('OPEN', 'RESOLVED') NOT NULL DEFAULT 'OPEN',
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `parent_feedback_schoolId_status_createdAt_idx` (`schoolId`, `status`, `createdAt`),
  INDEX `parent_feedback_parentId_createdAt_idx` (`parentId`, `createdAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `teacher_attendance` (
  `id` CHAR(36) NOT NULL,
  `teacherId` CHAR(36) NOT NULL,
  `date` DATE NOT NULL,
  `status` ENUM('PRESENT', 'LATE', 'ABSENT', 'EXCUSED') NOT NULL DEFAULT 'PRESENT',
  `note` VARCHAR(300) NULL,
  `recordedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `teacher_attendance_teacherId_date_key` (`teacherId`, `date`),
  INDEX `teacher_attendance_date_status_idx` (`date`, `status`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `student_activities` (
  `id` CHAR(36) NOT NULL,
  `studentId` CHAR(36) NOT NULL,
  `recordedById` CHAR(36) NOT NULL,
  `title` VARCHAR(160) NOT NULL,
  `category` VARCHAR(80) NOT NULL,
  `occurredAt` DATE NOT NULL,
  `note` VARCHAR(500) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  INDEX `student_activities_studentId_occurredAt_idx` (`studentId`, `occurredAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `parent_feedback` ADD CONSTRAINT `parent_feedback_schoolId_fkey` FOREIGN KEY (`schoolId`) REFERENCES `schools`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `parent_feedback` ADD CONSTRAINT `parent_feedback_parentId_fkey` FOREIGN KEY (`parentId`) REFERENCES `parents`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE `parent_feedback` ADD CONSTRAINT `parent_feedback_teacherId_fkey` FOREIGN KEY (`teacherId`) REFERENCES `teachers`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE `teacher_attendance` ADD CONSTRAINT `teacher_attendance_teacherId_fkey` FOREIGN KEY (`teacherId`) REFERENCES `teachers`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `student_activities` ADD CONSTRAINT `student_activities_studentId_fkey` FOREIGN KEY (`studentId`) REFERENCES `students`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `student_activities` ADD CONSTRAINT `student_activities_recordedById_fkey` FOREIGN KEY (`recordedById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
