CREATE TABLE IF NOT EXISTS "user_resume_profiles" (
  "id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "file_name" TEXT NOT NULL,
  "raw_text" TEXT NOT NULL,
  "summary" TEXT NOT NULL,
  "structured_data" JSONB NOT NULL,
  "parsing_status" TEXT NOT NULL DEFAULT 'completed',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "user_resume_profiles_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "user_resume_profiles_user_id_key" UNIQUE ("user_id"),
  CONSTRAINT "user_resume_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
