import { View, Image, StyleSheet, Text, PressEvent } from "react-native";
import { useRef, useState } from "react";
import { Map, Camera, Layer, Marker, type MapRef, type MarkerRef } from "@maplibre/maplibre-react-native";
import { FeedPost } from '@/components/feed-post';

const tree_icon = require('@/assets/images/tree-icon.png');

export default function MapScreen() {
  const post_id = "b3e64550-e784-40f0-9257-246bda379534";
  const post_lngLat = [-123.281396588718, 44.5595308654453];
  const center_or = [-120.6032, 43.8137];

  const mapRef = useRef<MapRef>(null);
//   const markerRef = useRef<MarkerRef>(null);
  const [zoom, setZoom] = useState(5);
  const [ selectedPost, setSelectedPost ] = useState<string | null>(null);


  const ORIGINAL_WIDTH = 400;
  const ORIGINAL_HEIGHT = 380;
  const SCALE = 0.5;

  const handleMapPress = (event: any) => {
    event.stopPropagation();
    setSelectedPost(null);
    console.log("meow");
  }
  const handleRegionChanging = async () => {
    const currentZoom = await mapRef.current?.getZoom();
    if (currentZoom !== undefined && zoom !== currentZoom) {
      console.log(currentZoom)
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
      <Camera center={post_lngLat} zoom={14} />
      {zoom >= 12 && (
        <Marker
          id={post_id}
          lngLat={post_lngLat}
          onPress={(event) => {
              event.stopPropagation();
              setSelectedPost(post_id); // Selects this post and shows the FeedPost view
            }}
        >
          {selectedPost === post_id ? (
            <View
              style={{
                backgroundColor: "#ffffff",
                borderColor: "#000000",
                borderWidth: 5,
                borderRadius: 14,
                width: ORIGINAL_WIDTH * SCALE,
                height: ORIGINAL_HEIGHT * SCALE,
                alignItems: 'center',
                justifyContent: 'center',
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
                <FeedPost postId={post_id} />
              </View>
            </View>
          ) : (
            <Image
              source={tree_icon}
              style={{ width: 50, height: 50, resizeMode: 'contain' }}
            />
          )}
        </Marker>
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
    backgroundColor: '#FF0000'
  },
  pinText: { color: "#ffffff", fontWeight: "600" },
  imageContainer: {
    flex: 1,
  },
});