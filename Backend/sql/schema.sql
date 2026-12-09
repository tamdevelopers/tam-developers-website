-- TAM Developers (real estate): complete database schema (latest version, 15 tables)
CREATE DATABASE IF NOT EXISTS tam_real_estate
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE tam_real_estate;

-- ============================================================
-- ACCESS (3 tables)
-- ============================================================

CREATE TABLE admins (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) DEFAULT NULL,
  role ENUM('super_admin','admin') NOT NULL DEFAULT 'admin',
  permissions JSON DEFAULT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at DATETIME DEFAULT NULL,
  password_changed_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE admin_tokens (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  admin_id INT UNSIGNED NOT NULL,
  purpose ENUM('invite','reset') NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY token_hash (token_hash),
  KEY idx_admin_tokens_admin (admin_id),
  CONSTRAINT fk_admin_tokens_admin FOREIGN KEY (admin_id)
    REFERENCES admins (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  admin_id INT UNSIGNED DEFAULT NULL,
  action VARCHAR(40) NOT NULL,
  entity VARCHAR(50) NOT NULL,
  entity_id INT UNSIGNED DEFAULT NULL,
  details JSON DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ip VARCHAR(45) DEFAULT NULL,
  PRIMARY KEY (id),
  KEY fk_audit_admin (admin_id),
  KEY idx_audit_entity (entity, entity_id),
  CONSTRAINT fk_audit_admin FOREIGN KEY (admin_id)
    REFERENCES admins (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- PROPERTIES (5 tables)
-- ============================================================

CREATE TABLE properties (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  property_code VARCHAR(20) NOT NULL,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  listing_type ENUM('buy','sell') NOT NULL,
  property_type ENUM('house','apartment','villa','farm_house','land','plot') NOT NULL,
  location VARCHAR(255) NOT NULL,
  map_url VARCHAR(500) DEFAULT NULL,
  price DECIMAL(14,2) NOT NULL,
  price_unit ENUM('total','per_sqft') NOT NULL DEFAULT 'total',
  area DECIMAL(12,2) DEFAULT NULL,
  area_unit VARCHAR(20) NOT NULL DEFAULT 'sq.ft',
  bedrooms TINYINT UNSIGNED DEFAULT NULL,
  bathrooms TINYINT UNSIGNED DEFAULT NULL,
  parking TINYINT UNSIGNED DEFAULT NULL,
  furnishing ENUM('Unfurnished','Semi-furnished','Fully furnished','N/A') DEFAULT NULL,
  facing ENUM('North','South','East','West') DEFAULT NULL,
  frontage VARCHAR(30) DEFAULT NULL,
  road_width VARCHAR(30) DEFAULT NULL,
  developer_name VARCHAR(150) DEFAULT NULL,
  total_plots INT UNSIGNED DEFAULT NULL,
  approval_status VARCHAR(100) DEFAULT NULL,
  approval_number VARCHAR(100) DEFAULT NULL,
  video_url VARCHAR(500) DEFAULT NULL,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  is_pinned TINYINT(1) NOT NULL DEFAULT 0,
  display_order INT NOT NULL DEFAULT 0,
  contact_name VARCHAR(150) DEFAULT NULL,
  contact_phone VARCHAR(20) DEFAULT NULL,
  contact_email VARCHAR(150) DEFAULT NULL,
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'approved',
  source ENUM('admin','seller') NOT NULL DEFAULT 'admin',
  posted_at DATE DEFAULT NULL,
  created_by INT UNSIGNED DEFAULT NULL,
  approved_by INT UNSIGNED DEFAULT NULL,
  approved_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY property_code (property_code),
  KEY fk_properties_created_by (created_by),
  KEY fk_properties_approved_by (approved_by),
  KEY idx_props_public (status, deleted_at, listing_type, property_type),
  KEY idx_props_location (location),
  KEY idx_props_price (price),
  CONSTRAINT fk_properties_approved_by FOREIGN KEY (approved_by)
    REFERENCES admins (id) ON DELETE SET NULL,
  CONSTRAINT fk_properties_created_by FOREIGN KEY (created_by)
    REFERENCES admins (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE property_images (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  property_id INT UNSIGNED NOT NULL,
  image_path VARCHAR(500) NOT NULL,
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_images_property (property_id),
  CONSTRAINT fk_images_property FOREIGN KEY (property_id)
    REFERENCES properties (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE property_videos (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  property_id INT UNSIGNED NOT NULL,
  video_type ENUM('upload','link') NOT NULL,
  video_url VARCHAR(500) NOT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_videos_property (property_id),
  CONSTRAINT fk_videos_property FOREIGN KEY (property_id)
    REFERENCES properties (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE property_info (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  property_id INT UNSIGNED NOT NULL,
  label VARCHAR(100) NOT NULL,
  value VARCHAR(300) DEFAULT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_info_property (property_id),
  CONSTRAINT fk_info_property FOREIGN KEY (property_id)
    REFERENCES properties (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE property_tags (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  property_id INT UNSIGNED NOT NULL,
  tag_type ENUM('amenity','feature') NOT NULL,
  label VARCHAR(150) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_tags_property (property_id, tag_type),
  CONSTRAINT fk_tags_property FOREIGN KEY (property_id)
    REFERENCES properties (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- ENQUIRIES (2 tables)
-- ============================================================

CREATE TABLE enquiries (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  property_id INT UNSIGNED DEFAULT NULL,
  name VARCHAR(150) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(150) DEFAULT NULL,
  address VARCHAR(255) DEFAULT NULL,
  message TEXT,
  status ENUM('new','contacted','closed') NOT NULL DEFAULT 'new',
  source VARCHAR(100) DEFAULT NULL,
  property_text VARCHAR(200) DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY fk_enquiries_property (property_id),
  KEY idx_enquiries_status (status, created_at),
  CONSTRAINT fk_enquiries_property FOREIGN KEY (property_id)
    REFERENCES properties (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE enquiry_notes (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  enquiry_id INT UNSIGNED NOT NULL,
  note TEXT NOT NULL,
  author_name VARCHAR(100) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT NULL,
  updated_by VARCHAR(100) DEFAULT NULL,
  PRIMARY KEY (id),
  KEY idx_enquiry_notes_enquiry (enquiry_id),
  CONSTRAINT fk_enquiry_notes_enquiry FOREIGN KEY (enquiry_id)
    REFERENCES enquiries (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================================
-- WEBSITE CONTENT (4 tables: settings, text, hero, about)
-- ============================================================

CREATE TABLE site_settings (
  setting_key VARCHAR(50) NOT NULL,
  setting_value VARCHAR(255) NOT NULL,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE page_content (
  content_key VARCHAR(100) NOT NULL,
  content_value TEXT,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (content_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE hero_slides (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  slide_type ENUM('property','image','video') NOT NULL,
  property_id INT UNSIGNED DEFAULT NULL,
  media_path VARCHAR(500) DEFAULT NULL,
  caption VARCHAR(200) DEFAULT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY fk_hero_property (property_id),
  CONSTRAINT fk_hero_property FOREIGN KEY (property_id)
    REFERENCES properties (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE about_blocks (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  heading TEXT,
  intro TEXT,
  body TEXT,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  image_path VARCHAR(500) DEFAULT NULL,
  image_position VARCHAR(10) NOT NULL DEFAULT 'left',
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE about_images (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  image_path VARCHAR(500) NOT NULL,
  caption VARCHAR(200) DEFAULT NULL,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;