create or replace function public.require_article_text() returns trigger language plpgsql set search_path='' as $$
begin
 if btrim(new.title)='' or btrim(new.category)='' or btrim(new.description)='' or btrim(new.body)='' then
   raise exception 'Başlık, kategori, açıklama ve yazı metni boş kalamaz.' using errcode='23514';
 end if;
 return new;
end $$;
create trigger require_article_text before insert or update of title,category,description,body on public.articles for each row execute function public.require_article_text();
