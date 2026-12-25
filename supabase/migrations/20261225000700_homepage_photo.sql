-- The homepage photo now sits beside the ordering steps. A picture chosen in the CMS stays as it is.
update public.site_content set value = jsonb_set(value, '{imageUrl}', to_jsonb('https://images.unsplash.com/photo-1758652921017-eec74f770f37?auto=format&fit=crop&w=1600&q=80'::text))
  where key = 'hero' and value ->> 'imageUrl' = 'https://images.unsplash.com/photo-1600657644140-aa5b5e003829?auto=format&fit=crop&w=1600&q=80';
