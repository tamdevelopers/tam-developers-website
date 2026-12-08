-- ============================================================
-- TAM Real Estate - MySQL 8 schema
-- Run once:  mysql -u root -p < schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS tam_real_estate
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE tam_real_estate;

-- ------------------------------------------------------------
-- 1. Admin users (login for /admin)
-- ------------------------------------------------------------
CREATE TABLE admins (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name           VARCHAR(100)  NOT NULL,
  email          VARCHAR(150)  NOT NULL UNIQUE,
  password_hash  VARCHAR(255)  NOT NULL,            -- bcrypt hash, never plain text
  role           ENUM('super_admin', 'admin') NOT NULL DEFAULT 'admin',
  is_active      TINYINT(1)    NOT NULL DEFAULT 1,
  last_login_at  DATETIME      NULL,
  created_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 2. Properties (main table - one row per listing)
--    Admin-created rows go in as 'approved'.
--    Sell-page submissions go in as 'pending' until approved.
-- ------------------------------------------------------------
CREATE TABLE properties (
  id                INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  property_code     VARCHAR(20)   NOT NULL UNIQUE,          -- public code, e.g. SMR-0001
  name              VARCHAR(200)  NOT NULL,
  description       TEXT          NULL,

  listing_type      ENUM('buy', 'sell') NOT NULL,           -- matches frontend filter values
  property_type     ENUM('House', 'Apartment', 'Villa', 'Farm House', 'Land', 'Plot') NOT NULL,

  location          VARCHAR(255)  NOT NULL,
  price             DECIMAL(14,2) NOT NULL,
  price_unit        ENUM('total', 'per_sqft') NOT NULL DEFAULT 'total',
  area              DECIMAL(12,2) NULL,
  area_unit         VARCHAR(20)   NOT NULL DEFAULT 'sq.ft',

  bedrooms          TINYINT UNSIGNED NULL,
  bathrooms         TINYINT UNSIGNED NULL,
  parking           TINYINT UNSIGNED NULL,
  furnishing        ENUM('Unfurnished', 'Semi-furnished', 'Fully furnished', 'N/A') NULL,
  facing            ENUM('North', 'South', 'East', 'West') NULL,
  frontage          VARCHAR(30)   NULL,                     -- e.g. "30 ft"
  road_width        VARCHAR(30)   NULL,                     -- e.g. "24 ft"

  developer_name    VARCHAR(150)  NULL,
  total_plots       INT UNSIGNED  NULL,
  approval_status   VARCHAR(100)  NULL,                     -- e.g. "DTCP Approved"
  approval_number   VARCHAR(100)  NULL,

  video_url         VARCHAR(500)  NULL,
  is_featured       TINYINT(1)    NOT NULL DEFAULT 0,

  contact_name      VARCHAR(150)  NULL,                     -- seller or listing contact
  contact_phone     VARCHAR(20)   NULL,
  contact_email     VARCHAR(150)  NULL,

  status            ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'approved',
  source            ENUM('admin', 'seller') NOT NULL DEFAULT 'admin',
  posted_at         DATE          NULL,

  created_by        INT UNSIGNED  NULL,
  approved_by       INT UNSIGNED  NULL,
  approved_at       DATETIME      NULL,

  created_at        TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at        DATETIME      NULL,                     -- soft delete: NULL = active

  CONSTRAINT fk_properties_created_by  FOREIGN KEY (created_by)  REFERENCES admins(id) ON DELETE SET NULL,
  CONSTRAINT fk_properties_approved_by FOREIGN KEY (approved_by) REFERENCES admins(id) ON DELETE SET NULL,

  INDEX idx_props_public (status, deleted_at, listing_type, property_type),
  INDEX idx_props_location (location),
  INDEX idx_props_price (price)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 3. Images (many per property; one is primary)
-- ------------------------------------------------------------
CREATE TABLE property_images (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  property_id  INT UNSIGNED NOT NULL,
  image_path   VARCHAR(500) NOT NULL,                       -- e.g. /uploads/properties/SMR-0001-1.jpg
  is_primary   TINYINT(1)   NOT NULL DEFAULT 0,
  sort_order   SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_images_property FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  INDEX idx_images_property (property_id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 4. Survey numbers (plot / land listings)
-- ------------------------------------------------------------
CREATE TABLE property_survey_numbers (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  property_id     INT UNSIGNED NOT NULL,
  survey_number   VARCHAR(100) NOT NULL,                    -- e.g. "369/2A1"
  CONSTRAINT fk_survey_property FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  INDEX idx_survey_property (property_id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 5. Individual plots inside a layout
-- ------------------------------------------------------------
CREATE TABLE property_plots (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  property_id    INT UNSIGNED NOT NULL,
  plot_number    SMALLINT UNSIGNED NOT NULL,
  area_sq_ft     DECIMAL(10,2) NOT NULL,
  survey_number  VARCHAR(100) NULL,
  CONSTRAINT fk_plots_property FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  UNIQUE KEY uq_plot_per_property (property_id, plot_number)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 6. Road details (one line each, e.g. "24 feet road")
-- ------------------------------------------------------------
CREATE TABLE property_road_details (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  property_id  INT UNSIGNED NOT NULL,
  description  VARCHAR(255) NOT NULL,
  sort_order   SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  CONSTRAINT fk_roads_property FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  INDEX idx_roads_property (property_id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 7. Nearby places with optional distance
-- ------------------------------------------------------------
CREATE TABLE property_nearby_places (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  property_id    INT UNSIGNED NOT NULL,
  place_name     VARCHAR(150) NOT NULL,
  distance_text  VARCHAR(100) NULL,                         -- e.g. "700 ft from site"
  CONSTRAINT fk_nearby_property FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  INDEX idx_nearby_property (property_id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 8. Amenities and features (both are short tag lists)
-- ------------------------------------------------------------
CREATE TABLE property_tags (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  property_id  INT UNSIGNED NOT NULL,
  tag_type     ENUM('amenity', 'feature') NOT NULL,
  label        VARCHAR(150) NOT NULL,
  CONSTRAINT fk_tags_property FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
  INDEX idx_tags_property (property_id, tag_type)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 9. Enquiries (from the "Interested in this property?" form)
-- ------------------------------------------------------------
CREATE TABLE enquiries (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  property_id  INT UNSIGNED NULL,                           -- NULL if sent from general contact page
  name         VARCHAR(150) NOT NULL,
  phone        VARCHAR(20)  NOT NULL,
  email        VARCHAR(150) NULL,
  address      VARCHAR(255) NULL,
  message      TEXT         NULL,
  status       ENUM('new', 'contacted', 'closed') NOT NULL DEFAULT 'new',
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_enquiries_property FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE SET NULL,
  INDEX idx_enquiries_status (status, created_at)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- 10. Audit log (who changed what, for edit/delete history)
-- ------------------------------------------------------------
CREATE TABLE audit_logs (
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  admin_id     INT UNSIGNED NULL,
  action       ENUM('create', 'update', 'delete', 'approve', 'reject', 'login') NOT NULL,
  entity       VARCHAR(50)  NOT NULL,                       -- e.g. 'property'
  entity_id    INT UNSIGNED NULL,
  details      JSON         NULL,
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_admin FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE SET NULL,
  INDEX idx_audit_entity (entity, entity_id)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Seed: first super admin (password hash must be generated by
-- the backend with bcrypt - do NOT store plain text here).
-- ------------------------------------------------------------
-- INSERT INTO admins (name, email, password_hash, role)
-- VALUES ('Super Admin', 'admin@realestate.com', '<bcrypt-hash>', 'super_admin');
