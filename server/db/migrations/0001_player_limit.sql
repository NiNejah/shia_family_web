CREATE FUNCTION check_player_limit() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (SELECT count(*) FROM player WHERE session_id = NEW.session_id AND removed_at IS NULL) > 30 THEN
    RAISE EXCEPTION 'room is full' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER player_limit AFTER INSERT OR UPDATE OF removed_at ON player
FOR EACH ROW WHEN (NEW.removed_at IS NULL) EXECUTE FUNCTION check_player_limit();
