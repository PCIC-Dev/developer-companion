
-- ----------------------------------------------------------------------------
-- Application approval and rejection.
-- All related changes happen in one transaction.
-- Called only by the API using the service_role key.
-- ----------------------------------------------------------------------------

-- Approve an application and activate its member.
create or replace function public.approve_application(
  p_application_id uuid,
  p_admin_id uuid
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member_id uuid;
begin
  -- Verify the administrator.
  if not exists (
    select 1
    from members
    where id = p_admin_id
      and status = 'active'
      and is_admin = true
  ) then
    raise exception 'Only active administrators can approve applications';
  end if;

  -- Approve only a pending application.
  update applications
     set status = 'approved',
         decided_by = p_admin_id,
         decided_at = now(),
         decision_reason = null
   where id = p_application_id
     and status = 'pending'
  returning member_id into v_member_id;

  if v_member_id is null then
    raise exception 'Application % does not exist or is not pending',
      p_application_id;
  end if;

  -- Activate the member.
  update members
     set status = 'active',
         updated_at = now()
   where id = v_member_id;

  -- Notify the applicant.
  insert into notifications (
    member_id, event_type, title, body, link, dedupe_key
  )
  values (
    v_member_id,
    'application.approved',
    'Your application was approved',
    'Your membership application has been approved. Welcome!',
    '/profile',
    'application.approved:' || p_application_id::text
  )
  on conflict (member_id, dedupe_key) do nothing;
end;
$$;


-- Reject an application and save the administrator's reason.
create or replace function public.reject_application(
  p_application_id uuid,
  p_admin_id uuid,
  p_reason text
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_member_id uuid;
begin
  -- Verify the administrator.
  if not exists (
    select 1
    from members
    where id = p_admin_id
      and status = 'active'
      and is_admin = true
  ) then
    raise exception 'Only active administrators can reject applications';
  end if;

  -- Require a meaningful rejection reason.
  if p_reason is null or char_length(trim(p_reason)) = 0 then
    raise exception 'A rejection reason is required';
  end if;

  -- Reject only a pending application.
  update applications
     set status = 'rejected',
         decided_by = p_admin_id,
         decided_at = now(),
         decision_reason = trim(p_reason)
   where id = p_application_id
     and status = 'pending'
  returning member_id into v_member_id;

  if v_member_id is null then
    raise exception 'Application % does not exist or is not pending',
      p_application_id;
  end if;

  -- Notify the applicant.
  insert into notifications (
    member_id, event_type, title, body, link, dedupe_key
  )
  values (
    v_member_id,
    'application.rejected',
    'Your application was not approved',
    'Reason: ' || trim(p_reason),
    '/profile',
    'application.rejected:' || p_application_id::text
  )
  on conflict (member_id, dedupe_key) do nothing;
end;
$$;


-- Restrict execution to the backend service_role.
revoke execute on function public.approve_application(uuid, uuid)
  from public, anon, authenticated;

revoke execute on function public.reject_application(uuid, uuid, text)
  from public, anon, authenticated;

grant execute on function public.approve_application(uuid, uuid)
  to service_role;

grant execute on function public.reject_application(uuid, uuid, text)
  to service_role;
