import * as ImagePicker from 'expo-image-picker';
import * as Linking from 'expo-linking';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import Screen from '@/components/screen';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, radius, spacing, typography } from '@/constants/theme';

export default function UploadScreen() {
  const [asset, setAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [showAppOptions, setShowAppOptions] = useState(false);

  const handleResult = (result: ImagePicker.ImagePickerResult) => {
    if (!result.canceled) {
      setAsset(result.assets[0]);
      setShowAppOptions(true);
    }
  };

  const pickImageAsync = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 1,
      exif: true, // photo metadata
    });
    handleResult(result);
  };

  const openCameraAsync = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      alert('Permission required to use camera!');
      if (!permission.canAskAgain) Linking.openSettings();
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 1,
      exif: true,
    });
    handleResult(result);
  };

  const onReset = () => {
    setAsset(null);
    setShowAppOptions(false);
  };

  const onAddSighting = () => {
    // we will implement this later
  };

  const onSaveImageAsync = async () => {
    // we will implement this later
  };

  return (
    <Screen style={styles.screen}>
       <View style={styles.content}>
        {/* Preview card */}
        <View style={styles.previewCard}>
          {asset ? (
            <Image source={{ uri: asset.uri }} style={styles.previewImage} />
          ) : (
            <View style={styles.dropzone}>
              <Ionicons name="leaf-outline" size={48} color={colors.primary} />
              <Text style={styles.title}>Upload a sighting</Text>
              <Text style={styles.subtitle}>
                Take a photo or choose one from your library
              </Text>
            </View>
          )}
        </View>

        {showAppOptions ? (
          // POST UPLOAD OPTIONS
          <View style={styles.buttonRow}>
            <Pressable
              onPress={onReset}
              accessibilityLabel="Reset"
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            >
              <Ionicons name="refresh" size={22} color={colors.primaryDark} />
            </Pressable>

            <Pressable
              onPress={onAddSighting}
              style={({ pressed }) => [
                styles.button,
                styles.primaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="add" size={22} color="#fff" />
              <Text style={styles.primaryButtonText}>Add sighting</Text>
            </Pressable>

            <Pressable
              onPress={onSaveImageAsync}
              accessibilityLabel="Save"
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            >
              <Ionicons name="download-outline" size={22} color={colors.primaryDark} />
            </Pressable>
          </View>
        ) : (
          // PRE UPLOAD OPTIONS
          <View style={styles.buttonRow}>
            <Pressable
              onPress={pickImageAsync}
              style={({ pressed }) => [
                styles.button,
                styles.secondaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="images-outline" size={20} color={colors.primaryDark} />
              <Text style={styles.secondaryButtonText}>Library</Text>
            </Pressable>

            <Pressable
              onPress={openCameraAsync}
              style={({ pressed }) => [
                styles.button,
                styles.primaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons name="camera-outline" size={20} color="#fff" />
              <Text style={styles.primaryButtonText}>Camera</Text>
            </Pressable>
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  content: {
    width: '100%',
    maxWidth: 420, // keeps it phone-sized on web
    gap: spacing.md,
  },
  previewCard: {
    width: '100%',
    aspectRatio: 3 / 4,
    padding: spacing.md,
    backgroundColor: colors.cardBackground,
    borderRadius: radius.md,
  },
  dropzone: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    borderRadius: radius.md,
  },
  previewImage: { flex: 1, borderRadius: radius.md },
  title: typography.username,
  subtitle: { ...typography.caption, textAlign: 'center' },

  buttonRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  button: {
    flex: 1,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.full,
  },
  iconButton: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: colors.primarySoft,
  },
  primaryButton: { backgroundColor: colors.primary },
  secondaryButton: { backgroundColor: colors.primarySoft },
  primaryButtonText: { fontSize: 16, fontWeight: '600', color: '#fff' },
  secondaryButtonText: { fontSize: 16, fontWeight: '600', color: colors.primaryDark },
  pressed: { opacity: 0.8 },
});