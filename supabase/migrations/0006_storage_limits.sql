-- 0006 — Storage bucket constraints (§28–29): enforce max size + image MIME
-- server-side, so client validation is backed by the backend. Idempotent.

update storage.buckets
set file_size_limit = 5242880,  -- 5 MB
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
where id in ('avatars', 'post-media', 'club-media', 'exercise-media');
