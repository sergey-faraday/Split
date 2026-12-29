-- The journal is append-only for everybody, the application included: a void is a new row, a
-- correction is a void and a new row. Only a transaction that says `set local
-- sochtemsya.maintenance = 'on'` may change or delete history: `pnpm demo:reset` does it for the
-- demo group.
CREATE FUNCTION forbid_journal_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF current_setting('sochtemsya.maintenance', true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION '% on "%" is forbidden: the journal is append-only', TG_OP, TG_TABLE_NAME
      USING ERRCODE = 'insufficient_privilege';
  END IF;
  IF TG_LEVEL = 'STATEMENT' THEN RETURN NULL; END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
DO $$
DECLARE journal text;
BEGIN
  FOREACH journal IN ARRAY
    ARRAY['expenses', 'expense_shares', 'expense_voids', 'transfers', 'transfer_voids']
  LOOP
    EXECUTE format('CREATE TRIGGER journal_append_only BEFORE UPDATE OR DELETE ON %I
      FOR EACH ROW EXECUTE FUNCTION forbid_journal_change()', journal);
    EXECUTE format('CREATE TRIGGER journal_no_truncate BEFORE TRUNCATE ON %I
      FOR EACH STATEMENT EXECUTE FUNCTION forbid_journal_change()', journal);
  END LOOP;
END $$;
--> statement-breakpoint
-- The sum of shares is now checked after a delete and after a share has moved to another expense.
CREATE OR REPLACE FUNCTION check_expense_shares() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  targets uuid[];
  target uuid;
  expected bigint;
  actual bigint;
BEGIN
  IF TG_TABLE_NAME = 'expenses' THEN targets := ARRAY[NEW.id];
  ELSIF TG_OP = 'INSERT' THEN targets := ARRAY[NEW.expense_id];
  ELSIF TG_OP = 'DELETE' THEN targets := ARRAY[OLD.expense_id];
  ELSE targets := ARRAY[OLD.expense_id, NEW.expense_id];
  END IF;
  FOREACH target IN ARRAY targets LOOP
    SELECT amount INTO expected FROM expenses WHERE id = target;
    -- The expense has been deleted together with its shares.
    CONTINUE WHEN NOT FOUND;
    SELECT coalesce(sum(amount), 0) INTO actual FROM expense_shares WHERE expense_id = target;
    IF actual <> expected THEN
      RAISE EXCEPTION 'expense % amounts to %, shares add up to %', target, expected, actual
        USING ERRCODE = 'check_violation', CONSTRAINT = 'expense_shares_sum';
    END IF;
  END LOOP;
  RETURN NULL;
END $$;
--> statement-breakpoint
DROP TRIGGER expense_shares_sum ON expense_shares;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER expense_shares_sum AFTER INSERT OR UPDATE OR DELETE ON expense_shares
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION check_expense_shares();
