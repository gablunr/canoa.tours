begin;

alter table public.guides
  add column if not exists search_intent text
  constraint guides_search_intent_check
  check (search_intent in ('planificar', 'comparar', 'descubrir', 'preparar')),
  add column if not exists content_updated_at timestamptz;

create or replace function public.track_guide_content_date()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if row(new.slug, new.silo, new.title, new.description, new.answer, new.sections::jsonb, new.faqs::jsonb, new.tour_product_id, new.tour_note)
    is distinct from row(old.slug, old.silo, old.title, old.description, old.answer, old.sections::jsonb, old.faqs::jsonb, old.tour_product_id, old.tour_note)
  then
    new.content_updated_at := now();
  else
    new.content_updated_at := coalesce(old.content_updated_at, old.updated_at);
  end if;
  return new;
end;
$$;

revoke all on function public.track_guide_content_date() from public, anon, authenticated;

create or replace trigger track_guide_content_date
before update on public.guides
for each row execute function public.track_guide_content_date();

notify pgrst, 'reload schema';

commit;
