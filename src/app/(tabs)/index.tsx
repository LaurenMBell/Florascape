import { View, Image, StyleSheet } from "react-native";
import { Map, Camera, Layer } from "@maplibre/maplibre-react-native";

export default function MapScreen() {
  return (
    <View style={styles.container}>
      <Map
        mapStyle={"https://tiles.openfreemap.org/styles/liberty"}
        touchRotate={false}
      >
      <Camera center={[-120.6032, 43.8137]} zoom={5} />
      </Map>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#25292e" },
  map: { width: "100%", height: "100%" },
});