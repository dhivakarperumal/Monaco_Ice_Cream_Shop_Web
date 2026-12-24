-- Run once against monaco_ice_cream_db.
-- Converts ice_branches audit columns from numeric user IDs to users.user_id UUIDs.

SET @fallback_uuid = (
  SELECT user_id
  FROM users
  WHERE role = 'superadmin'
  ORDER BY id
  LIMIT 1
);

UPDATE ice_branches b
JOIN users u ON u.id = b.created_by
SET b.created_by = u.user_id
WHERE b.created_by IS NOT NULL;

UPDATE ice_branches b
JOIN users u ON u.id = b.updated_by
SET b.updated_by = u.user_id
WHERE b.updated_by IS NOT NULL;

UPDATE ice_branches b
JOIN users u ON u.id = b.approved_by
SET b.approved_by = u.user_id
WHERE b.approved_by IS NOT NULL;

UPDATE ice_branches b
JOIN users u ON u.id = b.rejected_by
SET b.rejected_by = u.user_id
WHERE b.rejected_by IS NOT NULL;

ALTER TABLE ice_branches
  MODIFY COLUMN created_by CHAR(36) NULL,
  MODIFY COLUMN updated_by CHAR(36) NULL,
  MODIFY COLUMN approved_by CHAR(36) NULL,
  MODIFY COLUMN rejected_by CHAR(36) NULL;

UPDATE ice_branches
SET created_by = @fallback_uuid
WHERE created_by IS NULL OR created_by = '';

ALTER TABLE ice_branches
  MODIFY COLUMN created_by CHAR(36) NOT NULL;

ALTER TABLE ice_branches
  ADD CONSTRAINT fk_ice_branches_created_by
  FOREIGN KEY (created_by) REFERENCES users(user_id);

ALTER TABLE ice_branches
  ADD CONSTRAINT fk_ice_branches_updated_by
  FOREIGN KEY (updated_by) REFERENCES users(user_id);
