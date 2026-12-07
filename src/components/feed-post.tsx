import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { supabase } from '@/lib/supabase';
import SinglePost from '@/components/single-post';
import { colors } from '@/constants/theme';

interface Post {
  id: string;
  created_at: string;
  sighting_time: string | null;
  lat: number;
  lng: number;
  image_path: string | null;
  likes: number;
  liked_by_me: boolean;
  scientific_name: string;
  user_id: string;
  username: string;
  avatar_uri: string | null;
  description: string | null;
  common_name: string | null;
  thumbhash: string | null
}

export function FeedPost({ postId }: { postId: string }) {
  const [post, setPost] = useState<Post | null>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [likePending, setLikePending] = useState(false);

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
      setLiked(data.liked_by_me);
      setLikeCount(data.likes);

      if (data.image_path) {
        const { data: signed } = await supabase.storage
          .from('sighting_upload_photos')
          .createSignedUrl(data.image_path, 60 * 60);
        setImageUri(signed?.signedUrl ?? null);
      }
    }

    load();
  }, [postId]);

  async function toggleLike() {
    if (likePending) return;
    const next = !liked;

    setLikePending(true);
    setLiked(next);
    setLikeCount((c) => c + (next ? 1 : -1));

    const { data: { session } } = await supabase.auth.getSession();
    const userId = session?.user.id;

    const { error } = next
      ? await supabase.from('sighting_likes').insert({ sighting_id: postId })
      : await supabase
          .from('sighting_likes')
          .delete()
          .eq('sighting_id', postId)
          .eq('user_id', userId);

    if (error) {
      setLiked(!next);
      setLikeCount((c) => c + (next ? -1 : 1));
      console.warn('Like failed:', error.message);
    }
    setLikePending(false);
  }

  if (error) {
    return <Text style={{ color: colors.text }}>Could not load post: {error}</Text>;
  }
  if (!post) return null;

  return (
    <SinglePost
      displayName={post.username}
      avatarUri={post.avatar_uri ?? undefined}
      imageUri={imageUri ?? undefined}
      likes={likeCount}
      liked={liked}
      onToggleLike={toggleLike}
      sightedDate={new Date(post.sighting_time ?? post.created_at).toLocaleDateString()}
      description={post.description ?? undefined}
      plantIdentification={post.common_name ?? post.scientific_name ?? ''}
      thumbhash={post.thumbhash}
      scientificName={post.common_name ? post.scientific_name : undefined}
    />
  );
}