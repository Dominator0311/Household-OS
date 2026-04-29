ALTER TABLE orders ADD CONSTRAINT chk_order_status
  CHECK (status IN ('submitted','accepted','out_for_delivery','delivered','cancelled'));
ALTER TABLE tasks ADD CONSTRAINT chk_task_status
  CHECK (status IN ('due','done','dropped','cancelled'));
ALTER TABLE tasks ADD CONSTRAINT chk_task_priority
  CHECK (priority IN ('normal','important','urgent'));
ALTER TABLE tasks ADD CONSTRAINT chk_task_type
  CHECK (task_type IN ('personal','staff','circle'));
ALTER TABLE household_memberships ADD CONSTRAINT chk_membership_role
  CHECK (role IN ('owner','admin','member'));
ALTER TABLE household_memberships ADD CONSTRAINT chk_membership_status
  CHECK (status IN ('active','invited','removed'));
ALTER TABLE expenses ADD CONSTRAINT chk_expense_verification
  CHECK (verification_status IN ('pending','verified','claimed'));
ALTER TABLE vendor_action_tokens ADD CONSTRAINT chk_token_action
  CHECK (action IN ('accept','out_for_delivery','delivered'));
