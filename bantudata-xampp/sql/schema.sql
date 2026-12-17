-- BantuData: skema MySQL / MariaDB (XAMPP).
-- Jalankan lewat install.php, atau impor berkas ini di phpMyAdmin pada database "bantudata".
-- NULL berarti "belum diketahui". Penghasilan nol disimpan sebagai 0.

CREATE TABLE IF NOT EXISTS cases (
  id CHAR(36) NOT NULL,
  case_reference VARCHAR(24) NOT NULL,
  access_token_hash CHAR(64) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'draft',
  province VARCHAR(60) NOT NULL,
  regency VARCHAR(80) NOT NULL,
  district VARCHAR(80) NULL,
  village VARCHAR(80) NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  retention_expires_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_cases_reference (case_reference),
  KEY ix_cases_retention (retention_expires_at),
  CONSTRAINT ck_cases_status CHECK (status IN ('draft', 'analyzed', 'report_generated', 'closed'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS household_profiles (
  case_id CHAR(36) NOT NULL,
  household_size TINYINT UNSIGNED NOT NULL,
  dependent_count TINYINT UNSIGNED NULL,
  residence_status VARCHAR(20) NOT NULL,
  employment_type VARCHAR(100) NULL,
  employment_status VARCHAR(20) NOT NULL,
  income_monthly INT UNSIGNED NULL,
  expenses_monthly INT UNSIGNED NULL,
  housing_condition VARCHAR(20) NOT NULL,
  economic_notes TEXT NULL,
  family_members_changed VARCHAR(8) NOT NULL,
  job_or_income_changed VARCHAR(8) NOT NULL,
  admin_data_issue VARCHAR(8) NOT NULL,
  change_notes TEXT NULL,
  desil TINYINT UNSIGNED NULL,
  desil_source VARCHAR(20) NOT NULL,
  has_supporting_documents VARCHAR(8) NOT NULL,
  documents LONGTEXT NOT NULL,
  PRIMARY KEY (case_id),
  CONSTRAINT fk_profile_case FOREIGN KEY (case_id) REFERENCES cases (id) ON DELETE CASCADE,
  CONSTRAINT ck_profile_size CHECK (household_size BETWEEN 1 AND 30),
  CONSTRAINT ck_profile_desil CHECK (desil IS NULL OR desil BETWEEN 1 AND 10)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Satu baris per jenis bantuan; satu baris dengan assistance_type NULL bila tidak ada yang disebut.
CREATE TABLE IF NOT EXISTS assistance_histories (
  id CHAR(36) NOT NULL,
  case_id CHAR(36) NOT NULL,
  position TINYINT UNSIGNED NOT NULL DEFAULT 0,
  assistance_type VARCHAR(20) NULL,
  previously_received VARCHAR(8) NOT NULL,
  last_received_period VARCHAR(7) NULL,
  reported_current_status VARCHAR(16) NOT NULL,
  status_source VARCHAR(24) NOT NULL,
  official_check VARCHAR(8) NOT NULL,
  official_check_result TEXT NULL,
  status_checked_at DATE NULL,
  PRIMARY KEY (id),
  KEY ix_history_case (case_id),
  CONSTRAINT fk_history_case FOREIGN KEY (case_id) REFERENCES cases (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS case_findings (
  id CHAR(36) NOT NULL,
  case_id CHAR(36) NOT NULL,
  rule_id VARCHAR(8) NOT NULL,
  code VARCHAR(48) NOT NULL,
  category VARCHAR(80) NOT NULL,
  title VARCHAR(120) NOT NULL,
  evidence_summary LONGTEXT NOT NULL,
  explanation TEXT NOT NULL,
  certainty_status VARCHAR(24) NOT NULL,
  recommended_action TEXT NOT NULL,
  rule_version VARCHAR(16) NOT NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  KEY ix_findings_case (case_id),
  CONSTRAINT fk_findings_case FOREIGN KEY (case_id) REFERENCES cases (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Isi dokumen dan berkas tidak disimpan; PDF dibuat saat diminta.
CREATE TABLE IF NOT EXISTS report_metadata (
  id CHAR(36) NOT NULL,
  case_id CHAR(36) NOT NULL,
  document_type VARCHAR(24) NOT NULL,
  generated_at DATETIME NOT NULL,
  expires_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  KEY ix_reports_case (case_id),
  CONSTRAINT fk_reports_case FOREIGN KEY (case_id) REFERENCES cases (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS official_sources (
  id VARCHAR(40) NOT NULL,
  title VARCHAR(200) NOT NULL,
  publisher VARCHAR(100) NOT NULL,
  url VARCHAR(300) NOT NULL,
  publication_date DATE NULL,
  last_verified_at DATE NOT NULL,
  note TEXT NOT NULL,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
