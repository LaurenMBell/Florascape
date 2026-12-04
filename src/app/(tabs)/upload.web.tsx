/*
ImagePicker.launchCameraAsync doesn't work on web, so web users will only have the option 
upload photos from their filesystems
*/
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Platform, StyleSheet, View, Pressable, ScrollView, Text, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { decode } from 'base64-arraybuffer';

import Button from '@/components/buttons/button';
import ImageViewer from '@/components/image-viewer';

import CircleButton from '@/components/buttons/circle-button';
import IconButton from '@/components/buttons/icon-button';

const PlaceholderImage = require('@/assets/images/upload_default.png');

const placeholder_species = [
  'Sword Fern',
  'Sequoia',
  'Japanese Maple',
  'Douglas Fir',
  'Bigleaf Maple'
];

type LatLng = { lat: number; lng: number };

// EXIF dates look like "2026:11:28 14:03:22"
function parseExifDate(exif?: Record<string, any> | null): Date | null {
  const raw = exif?.DateTimeOriginal ?? exif?.DateTime;
  if (typeof raw !== 'string') return null;
  const m = raw.match(/^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/);
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
}

function parseExifLocation(exif?: Record<string, any> | null): LatLng | null {
  if (!exif || exif.GPSLatitude == null || exif.GPSLongitude == null) return null;
  let lat = Number(exif.GPSLatitude);
  let lng = Number(exif.GPSLongitude);
  if (!isFinite(lat) || !isFinite(lng)) return null;
  // some platforms give unsigned values plus a hemisphere ref
  if (exif.GPSLatitudeRef === 'S') lat = -Math.abs(lat);
  if (exif.GPSLongitudeRef === 'W') lng = -Math.abs(lng);
  return { lat, lng };
}

// local-time YYYY-MM-DD (toISOString would shift the date to UTC)
function toDateInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

async function uploadPhoto(asset: ImagePicker.ImagePickerAsset) {
  if (!asset.base64) throw new Error('Image has no base64 data');

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) throw new Error('Not signed in');

  const ext = asset.mimeType?.split('/')[1] ?? 'jpg';
  const path = `${user.id}/${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from('sighting_upload_photos')
    .upload(path, decode(asset.base64), {
      contentType: asset.mimeType ?? 'image/jpeg',
    });

  if (error) throw error;
  return path;
}

export default function UploadScreen() {
  // photo state
  const [asset, setAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [showAppOptions, setShowAppOptions] = useState(false);
  const [uploading, setUploading] = useState(false);

  // form state
  const [species, setSpecies] = useState<string | null>(null);
  const [speciesOpen, setSpeciesOpen] = useState(false);
  const [caption, setCaption] = useState('');
  const [dateText, setDateText] = useState('');
  const [location, setLocation] = useState<LatLng | null>(null);

  const handleResult = (result: ImagePicker.ImagePickerResult) => {
    if (result.canceled) return;
    const picked = result.assets[0];
    setAsset(picked);

    // prefill from photo metadata; fall back to today / no location
    setDateText(toDateInput(parseExifDate(picked.exif) ?? new Date()));
    setLocation(parseExifLocation(picked.exif));
    setShowAppOptions(true);
  };

  const pickImageAsync = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
      exif: true,
      base64: true,
    });
    handleResult(result);
  };

  const onReset = () => {
    setAsset(null);
    setShowAppOptions(false);
    setSpecies(null);
    setSpeciesOpen(false);
    setCaption('');
    setDateText('');
    setLocation(null);
  };

  const onAddSighting = async () => {
    if (!asset || uploading) return;
    if (!species) {
      alert('Please choose a species.');
      return;
    }

    setUploading(true);
    try {
      const photoPath = await uploadPhoto(asset);

      // NOT PUSHED TO DB YET
      console.log('sighting draft:', {
        photoPath,
        species,
        caption: caption.trim(),
        date: dateText,
        location,
      });

      alert('Successful sighting upload!');
      onReset();
    } catch (e: any) {
      console.error(e);
      alert(`Upload failed: ${e.message}`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {showAppOptions ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.formContent}
          keyboardShouldPersistTaps="handled"
        >
          <ImageViewer imgSource={PlaceholderImage} selectedImage={asset?.uri} />

          <Text style={styles.label}>Species</Text>
          <Pressable style={styles.input} onPress={() => setSpeciesOpen((o) => !o)}>
            <Text style={species ? styles.inputText : styles.placeholder}>
              {species ?? 'Select a species…'}
            </Text>
          </Pressable>
          {speciesOpen && (
            <View style={styles.dropdown}>
              {placeholder_species.map((s) => (
                <Pressable
                  key={s}
                  style={styles.dropdownItem}
                  onPress={() => {
                    setSpecies(s);
                    setSpeciesOpen(false);
                  }}
                >
                  <Text style={styles.inputText}>{s}</Text>
                </Pressable>
              ))}
            </View>
          )}

          <Text style={styles.label}>Caption</Text>
          <TextInput
            style={[styles.input, styles.captionInput, styles.inputText]}
            value={caption}
            onChangeText={setCaption}
            placeholder="What did you see? Tell us about it!"
            placeholderTextColor="#777"
            multiline
            maxLength={280}
          />

          <Text style={styles.label}>Date</Text>
          <TextInput
            style={[styles.input, styles.inputText]}
            value={dateText}
            onChangeText={setDateText}
            placeholder="YYYY-MM-DD"
            placeholderTextColor="#777"
          />

          <Text style={styles.label}>Location</Text>
          <Text style={styles.locationText}>
            {location
              ? `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`
              : <TextInput 
                  style={[styles.input, styles.inputText]}
                  placeholder= "Add coordinates"
                />}
              
          </Text>

          <View style={styles.optionsRow}>
            <IconButton
              icon={{
                android: require('@expo/material-symbols/refresh.xml'),
                ios: 'arrow.counterclockwise',
                web: 'refresh',
              }}
              label="Reset"
              onPress={onReset}
            />
            <CircleButton onPress={onAddSighting} />
          </View>
        </ScrollView>
      ) : (
        <>
          <View style={styles.imageContainer}>
            <ImageViewer imgSource={PlaceholderImage} selectedImage={asset?.uri} />
          </View>
          <View style={styles.footerContainer}>
            <Button theme="primary" label="Photo Library" onPress={pickImageAsync} />
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#245809',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    alignSelf: 'stretch',
  },
  imageContainer: {
    flex: 1,
    paddingTop: Platform.select({ web: 96, default: 20 }),
  },
  footerContainer: {
    flex: 1 / 3,
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionsRow: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginTop: 20,
  },
  formContent: {
    alignItems: 'stretch',
    paddingHorizontal: 24,
    paddingTop: Platform.select({ web: 48, default: 12 }),
    paddingBottom: 48,
    gap: 6,
  },
  label: { color: '#fff', fontSize: 16, fontWeight: '600', marginTop: 12 },
  input: {
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  inputText: { color: '#111', fontSize: 16 },
  placeholder: { color: '#777', fontSize: 16 },
  captionInput: { minHeight: 70, textAlignVertical: 'top' },
  dropdown: { backgroundColor: '#fff', borderRadius: 10, overflow: 'hidden' },
  dropdownItem: { paddingHorizontal: 12, paddingVertical: 12 },
  locationText: { color: '#fff', fontSize: 16 },
});