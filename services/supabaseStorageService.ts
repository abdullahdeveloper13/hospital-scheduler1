import { supabase } from '@supabase/client';

const BUCKET = 'medical-files';

export async function uploadProfileImage(userId: string, uri: string) {
  const response = await fetch(uri);
  const blob = await response.blob();
  const path = `avatars/${userId}/${Date.now()}.jpg`;

  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
    upsert: false,
    contentType: 'image/jpeg',
  });

  if (error) {
    throw new Error(error.message);
  }

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
  return data.publicUrl;
}
