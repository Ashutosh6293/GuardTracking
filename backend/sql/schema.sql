-- ✅ Create database
CREATE DATABASE IF NOT EXISTS guard_patroling CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE guard_patroling;

-- ✅ Users table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  phone VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'guard') DEFAULT 'guard'
);

-- ✅ Checkpoints table
CREATE TABLE IF NOT EXISTS checkpoints (
  id INT AUTO_INCREMENT PRIMARY KEY,
  number INT UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  lat DOUBLE NOT NULL,
  lng DOUBLE NOT NULL,
  qr_path VARCHAR(255)
);

-- ✅ Routes table
CREATE TABLE IF NOT EXISTS routes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL
);

-- ✅ Route checkpoints (mapping table)
CREATE TABLE IF NOT EXISTS route_checkpoints (
  route_id INT NOT NULL,
  checkpoint_id INT NOT NULL,
  `order` INT,
  PRIMARY KEY(route_id, checkpoint_id),
  FOREIGN KEY (route_id) REFERENCES routes(id) ON DELETE CASCADE,
  FOREIGN KEY (checkpoint_id) REFERENCES checkpoints(id) ON DELETE CASCADE
);

-- ✅ Assignments (which guard → which route → on which date)
CREATE TABLE IF NOT EXISTS assignments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  route_id INT NOT NULL,
  guard_id INT NOT NULL,
  date DATE NOT NULL,
  FOREIGN KEY (route_id) REFERENCES routes(id) ON DELETE CASCADE,
  FOREIGN KEY (guard_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ✅ Patrol logs (scanning records)
CREATE TABLE IF NOT EXISTS patrol_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guard_id INT NOT NULL,
  checkpoint_id INT NOT NULL,
  scanned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  gps_lat DOUBLE,
  gps_lng DOUBLE,
  photo_path VARCHAR(255),
  status ENUM('on-time', 'late', 'invalid', 'out-of-range') DEFAULT 'on-time',
  FOREIGN KEY (guard_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (checkpoint_id) REFERENCES checkpoints(id) ON DELETE CASCADE
);
