-- New homepage photo. A picture chosen in the CMS stays as it is.
update public.site_content set value = jsonb_set(value, '{imageUrl}', to_jsonb('https://images.unsplash.com/photo-1600657644140-aa5b5e003829?auto=format&fit=crop&w=1600&q=80'::text))
  where key = 'hero' and value ->> 'imageUrl' = 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1600&q=80';
