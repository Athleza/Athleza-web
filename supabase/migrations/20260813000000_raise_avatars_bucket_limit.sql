-- Allow larger raw uploads into the avatars storage bucket (up to 15 MB) while
-- keeping strict MIME-type restrictions.

update storage.buckets
set file_size_limit = 15728640
where id = 'avatars';
