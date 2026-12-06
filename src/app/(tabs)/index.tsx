import { View, Image, StyleSheet, Text, PressEvent, ImageBackground } from "react-native";
import { useRef, useState, useMemo, useEffect } from "react";
import { Map, Camera, Layer, Marker, type MapRef } from "@maplibre/maplibre-react-native";
import { FeedPost } from '@/components/feed-post';
import { useAuthContext } from '@/hooks/use-auth-context';
import { supabase } from '@/lib/supabase';

const tree_icon = require('@/assets/images/tree-icon.png');

type Post = {
  id: string
  lng: number
  lat: number
}

export default function MapScreen() {
  const { profile } = useAuthContext();
//   const map_center = [-123.281396588718, 44.5595308654453];
  const map_center = [-123.27830083111, 44.5671775127839];
  const [ posts, setPosts ] = useState<Post[]>([])
  const [ error, setError ] = useState<string | null>(null);

  const mapRef = useRef<MapRef>(null);
  const [zoom, setZoom] = useState(5);
  const [ selectedPost, setSelectedPost ] = useState<string | null>(null);


  const ORIGINAL_WIDTH = 400;
  const ORIGINAL_HEIGHT = 380;
  const SCALE = 0.75;

  useEffect(() => {
    async function getPosts() {
      if(!profile?.id){
        return;
      }
      const { data, error } = await supabase
        .from('sighting_with_location')
        .select();
//         .eq('id', 'cca477d6-e463-45c8-9294-851720f30fba');

      if (error) {
        setError(error.message);
        return;
      }
      setPosts(data);
    }
    getPosts();
//     console.log(posts)

  }, [profile]);

  const orderedPosts = useMemo(() => {
    if(!selectedPost) return posts;
    const index = posts.findIndex(post => post.id === selectedPost);

    return [
        posts[index],
        ...posts.filter(post => post.id !== selectedPost)
    ];
  }, [posts, selectedPost]);

  const handleMapPress = (event: any) => {
    event.stopPropagation();
    setSelectedPost(null);
  }

  const handleRegionChanging = async () => {
    const currentZoom = await mapRef.current?.getZoom();
    if (currentZoom !== undefined && zoom !== currentZoom) {
//       console.log(currentZoom)
      setZoom(currentZoom);
    }
  };

  return (
    <View style={styles.container}>
      <Map
        ref={mapRef}
        mapStyle={"https://tiles.openfreemap.org/styles/liberty"}
        touchRotate={false}
        touchPitch={false}
        onRegionIsChanging={handleRegionChanging}
        onPress={(event) => {handleMapPress(event)}}
      >
      <Camera center={map_center} zoom={14} maxZoom={18.9}/>
      {/* Setting this to 19 means posts can't be clicked on at max zoom. Why? Who knows. */}
        {orderedPosts.map((post) => {
          if(zoom<12) {
            setSelectedPost(null);
            return;
          }
          const isSelected = selectedPost === post?.id;
          return(
            <Marker
              key={post?.id}
              lngLat={[post?.lng, post?.lat]}
              onPress={(event) => {
                  event.stopPropagation();
                  setSelectedPost(post?.id);
              }}
              anchor='top-left'
              offset={selectedPost === post?.id ? [-135, -120]: [-12.5, -12.5]}
            >
              {/* -135, -120 needs to be nitpicked, not sure if it's exactly centered */}
              {/* Comment out here because it won't let me put it in there :( */}
              <Image
                source={tree_icon}
                style={{
                  display: selectedPost === post?.id ? 'none' : 'flex',
                  width: 50,
                  height: 50,
                  justifyContent: 'center',
                  alignItems: 'center',
                  resizeMode: 'contain',
                  position: 'relative',
                 }}
              />
                <View
                  style={{
                    display: selectedPost === post?.id ? 'flex' : 'none',
                    backgroundColor: "#ffffff",
                    borderColor: "#000000",
                    borderWidth: 5,
                    borderRadius: 14,
                    width: ORIGINAL_WIDTH * SCALE,
                    height: ORIGINAL_HEIGHT * SCALE,
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                  }}
                >
                  <View
                    style={{
                      paddingHorizontal: 20,
                      paddingVertical: 10,
                      width: ORIGINAL_WIDTH,
                      height: ORIGINAL_HEIGHT,
                      transform: [{ scale: SCALE }],
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <FeedPost postId={post?.id} />
                  </View>
                </View>
            </Marker>
          );
          }


      )}


      </Map>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#25292e" },
  map: { width: "100%", height: "100%"},
  pin: {
    backgroundColor: "#ffffff",
    borderColor: "#000000",
    borderWidth: 5,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 5,
    height: 380,
    transform: [{scale: 0.5}],
  },
  pinText: { color: "#ffffff", fontWeight: "600" },
  imageContainer: {
    flex: 1,
  },
});