import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { supabase } from '@/lib/supabase';
import SinglePost from '@/components/single-post';
import { colors } from '@/constants/theme';

interface Post {
  id: string;
  created_at: string;
  lat: string;
  lng: string;
  image_path: string | null;
  likes: number;
  scientific_name: string;
  user_id: string;
  username: string;
  caption: string | null;
  common_name: string | null;
  thumbhash: string | null
}

export function FeedPost({ postId }: { postId: string }) {
  const [post, setPost] = useState<Post | null>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const { data, error } = await supabase
        .from('sighting_with_location')
        .select()
        .eq('id', postId)
        .single<Post>();

      if (error) {
        setError(error.message);
        return;
      }
      setPost(data);

      if (data.image_path) {
        const { data: signed } = await supabase.storage
          .from('sighting_upload_photos')
          .createSignedUrl(data.image_path, 60 * 60);
        setImageUri(signed?.signedUrl ?? null);
      }
    }

    load();
  }, [postId]);

  if (error) {
    return <Text style={{ color: colors.text }}>Could not load post: {error}</Text>;
  }
  if (!post) return null;

  return (
    <SinglePost
      displayName={post.username}
      imageUri={imageUri ?? undefined}
      likes={post.likes}
      sightedDate={new Date(post.created_at).toLocaleDateString()}
      caption={post.caption ?? undefined}
      plantIdentification={post.common_name ?? post.scientific_name ?? ''}
      thumbhash={post.thumbhash}
    />
  );
}