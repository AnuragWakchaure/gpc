-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('SUPER_ADMIN', 'ADMIN', 'REVIEWER');

-- CreateEnum
CREATE TYPE "SubmissionStatus" AS ENUM ('DRAFT', 'PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'CORRECTION_REQUESTED');

-- CreateEnum
CREATE TYPE "SectionCompletionStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED');

-- CreateTable
CREATE TABLE "admins" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "AdminRole" NOT NULL DEFAULT 'ADMIN',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gram_panchayat_submissions" (
    "id" TEXT NOT NULL,
    "submission_number" TEXT NOT NULL,
    "resume_token_hash" TEXT NOT NULL,
    "gram_panchayat_name" TEXT NOT NULL,
    "village_name" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "taluka" TEXT NOT NULL,
    "contact_person" TEXT NOT NULL,
    "mobile_number" TEXT NOT NULL,
    "email" TEXT,
    "status" "SubmissionStatus" NOT NULL DEFAULT 'DRAFT',
    "correction_remarks" TEXT,
    "submitted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gram_panchayat_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "submission_sections" (
    "id" TEXT NOT NULL,
    "submission_id" TEXT NOT NULL,
    "section_number" INTEGER NOT NULL,
    "section_name" TEXT NOT NULL,
    "section_data" JSONB NOT NULL DEFAULT '{}',
    "completion_status" "SectionCompletionStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "submission_sections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "uploaded_files" (
    "id" TEXT NOT NULL,
    "submission_id" TEXT NOT NULL,
    "section_id" TEXT,
    "section_name" TEXT NOT NULL,
    "field_key" TEXT NOT NULL,
    "original_filename" TEXT NOT NULL,
    "public_id" TEXT NOT NULL,
    "secure_url" TEXT NOT NULL,
    "resource_type" TEXT NOT NULL,
    "format" TEXT NOT NULL,
    "file_size" INTEGER NOT NULL,
    "access_mode" TEXT NOT NULL DEFAULT 'public',
    "file_hash" TEXT,
    "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "uploaded_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "submission_history" (
    "id" TEXT NOT NULL,
    "submission_id" TEXT NOT NULL,
    "previous_status" "SubmissionStatus",
    "new_status" "SubmissionStatus" NOT NULL,
    "remarks" TEXT,
    "changed_by" TEXT NOT NULL,
    "changed_by_admin_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "submission_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admins_email_key" ON "admins"("email");

-- CreateIndex
CREATE UNIQUE INDEX "gram_panchayat_submissions_submission_number_key" ON "gram_panchayat_submissions"("submission_number");

-- CreateIndex
CREATE INDEX "gram_panchayat_submissions_district_idx" ON "gram_panchayat_submissions"("district");

-- CreateIndex
CREATE INDEX "gram_panchayat_submissions_taluka_idx" ON "gram_panchayat_submissions"("taluka");

-- CreateIndex
CREATE INDEX "gram_panchayat_submissions_village_name_idx" ON "gram_panchayat_submissions"("village_name");

-- CreateIndex
CREATE INDEX "gram_panchayat_submissions_status_idx" ON "gram_panchayat_submissions"("status");

-- CreateIndex
CREATE INDEX "gram_panchayat_submissions_submitted_at_idx" ON "gram_panchayat_submissions"("submitted_at");

-- CreateIndex
CREATE INDEX "submission_sections_submission_id_section_number_idx" ON "submission_sections"("submission_id", "section_number");

-- CreateIndex
CREATE UNIQUE INDEX "submission_sections_submission_id_section_name_key" ON "submission_sections"("submission_id", "section_name");

-- CreateIndex
CREATE UNIQUE INDEX "uploaded_files_public_id_key" ON "uploaded_files"("public_id");

-- CreateIndex
CREATE INDEX "uploaded_files_submission_id_idx" ON "uploaded_files"("submission_id");

-- CreateIndex
CREATE INDEX "uploaded_files_section_id_idx" ON "uploaded_files"("section_id");

-- CreateIndex
CREATE INDEX "uploaded_files_submission_id_section_name_field_key_idx" ON "uploaded_files"("submission_id", "section_name", "field_key");

-- CreateIndex
CREATE INDEX "submission_history_submission_id_created_at_idx" ON "submission_history"("submission_id", "created_at");

-- AddForeignKey
ALTER TABLE "submission_sections" ADD CONSTRAINT "submission_sections_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "gram_panchayat_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "uploaded_files" ADD CONSTRAINT "uploaded_files_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "gram_panchayat_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "uploaded_files" ADD CONSTRAINT "uploaded_files_section_id_fkey" FOREIGN KEY ("section_id") REFERENCES "submission_sections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission_history" ADD CONSTRAINT "submission_history_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "gram_panchayat_submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission_history" ADD CONSTRAINT "submission_history_changed_by_admin_id_fkey" FOREIGN KEY ("changed_by_admin_id") REFERENCES "admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;
