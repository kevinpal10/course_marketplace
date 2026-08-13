-- security_invoker: la vista se ejecuta con los permisos del usuario que
-- consulta, no del dueno, para que siga respetando las politicas RLS de
-- `reviews` (visibles solo para cursos publicados o la propia resena).
create or replace view public.course_ratings
  with (security_invoker = true) as
select
  course_id,
  round(avg(rating)::numeric, 2) as average_rating,
  count(*) as review_count
from public.reviews
group by course_id;
