import { StyleSheet } from 'react-native';
import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Host, Column, Row, Text } from '@expo/ui';

interface Post {
  id: string;
  created_at: string;
  lat: string;
  lng: string;
  image_path: string;
  likes: number;
  scientific_name: string;
  user_id: string;
}

interface Props {
  postId: string;
}

export function FeedPost(props: Props) {
  const [postData, setPostData] = useState<Post | null>(null);
  const [error, setError] = useState<string | null>(null);
  let post_id = props.postId;
  console.log(post_id);

  useEffect(() => {
    async function getPostData() {
      const { data, error } = await supabase
        .from('sighting_with_location')
        .select()
        .eq('id', post_id)
        .single()
        .returns<Post>();

      if (error) {
        setError(error.message);
        return;
      }
      setPostData(data ?? null);
    }

    getPostData();
  }, [post_id]);

  if (error) {
    return (
      <Host style={styles.post}>
        <Text textStyle={styles.errorText}>
          Error loading post data: {error}
        </Text>
      </Host>
    );
  }

  return (
    <Host style={styles.post}>
      <Column spacing={8}>
        <Row spacing={4}>
          <Text textStyle={{ color: '#ffffff', fontSize: 20, fontWeight: '600' }}>
            Post ID: {props.postId}
          </Text>
        </Row>
        {postData && (
          <>
            <Text textStyle={styles.postText}>
              {postData?.scientific_name || 'Loading details...'}
            </Text>
            <Text textStyle={styles.postText}>
              {postData?.lat ?? 'Loading details...'}
            </Text>
            <Text textStyle={styles.postText}>
              {postData?.lng ?? 'Loading details...'}
            </Text>
            <Text textStyle={styles.postText}>
              {postData?.user_id ?? 'Loading details...'}
            </Text>
          </>
        )}
      </Column>
    </Host>
  );
}

const styles = StyleSheet.create({
  post: {
    width: '70%',
    minHeight: 200,
    alignSelf: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: '#30363d',
    borderBottomWidth: 1,
    borderBottomColor: '#414952',
    marginVertical: 8,
    borderRadius: 8,
  },
  errorText: {
    color: '#ff6b6b',
    fontSize: 14
  },
  postText: {
    color: '#8b949e',
    fontSize: 14 ,
  }
});