-- Replaces the first set of placeholder pictures with real photography.
-- Only rows that still use the original file are touched, so images chosen in the CMS stay as they are.
create temporary table photo_map (old text primary key, new text not null) on commit drop;
insert into photo_map values
  ('/images/japan.webp', 'https://images.unsplash.com/photo-1542051841857-5f90071e7989?auto=format&fit=crop&w=1600&q=80'),
  ('/images/singapore.webp', 'https://images.unsplash.com/photo-1525625293386-3f8f99389edd?auto=format&fit=crop&w=1600&q=80'),
  ('/images/south-korea.webp', 'https://images.unsplash.com/photo-1517154421773-0529f29ea451?auto=format&fit=crop&w=1600&q=80'),
  ('/images/united-states.webp', 'https://images.unsplash.com/photo-1485871981521-5b1fd3805eee?auto=format&fit=crop&w=1600&q=80'),
  ('/images/australia.webp', 'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=1600&q=80'),
  ('/images/france.webp', 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1600&q=80');
update public.destinations d set image_url = m.new from photo_map m where d.image_url = m.old;
update public.products p set image_url = m.new from photo_map m where p.image_url = m.old;
update public.site_content set value = jsonb_set(value, '{imageUrl}', to_jsonb('https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1600&q=80'::text))
  where key = 'hero' and value ->> 'imageUrl' = '/images/hero-terminal.webp';
