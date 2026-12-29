-- The sum of shares must equal the amount of the expense. The check is deferred to COMMIT,
-- because an expense and its shares are inserted by separate statements of one transaction.
CREATE FUNCTION check_expense_shares() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  target uuid;
  expected bigint;
  actual bigint;
BEGIN
  IF TG_TABLE_NAME = 'expenses' THEN target := NEW.id; ELSE target := NEW.expense_id; END IF;
  SELECT amount INTO expected FROM expenses WHERE id = target;
  SELECT coalesce(sum(amount), 0) INTO actual FROM expense_shares WHERE expense_id = target;
  IF actual <> expected THEN
    RAISE EXCEPTION 'expense % amounts to %, shares add up to %', target, expected, actual
      USING ERRCODE = 'check_violation', CONSTRAINT = 'expense_shares_sum';
  END IF;
  RETURN NULL;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER expenses_shares_sum AFTER INSERT OR UPDATE ON expenses
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_expense_shares();
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER expense_shares_sum AFTER INSERT OR UPDATE ON expense_shares
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_expense_shares();
