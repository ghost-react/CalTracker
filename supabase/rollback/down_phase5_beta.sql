-- ==============================================================================
-- Rollback for Phase 5 Schema: Drop beta_invites and feedback tables
-- ==============================================================================

drop table if exists feedback cascade;
drop table if exists beta_invites cascade;
