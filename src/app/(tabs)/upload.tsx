import * as ImagePicker from 'expo-image-picker';
import * as Linking from 'expo-linking';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import { Platform, StyleSheet, View, Pressable, ScrollView, Text, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '@/lib/supabase';
import { decode } from 'base64-arraybuffer';
import { thumbhashFromAsset } from '@/lib/image-utils'

import Button from '@/components/buttons/button';
import ImageViewer from '@/components/image-viewer';

import CircleButton from '@/components/buttons/circle-button';
import IconButton from '@/components/buttons/icon-button';

const PlaceholderImage = require('@/assets/images/upload_default.png');

type Organism = { scientific_name: string; common_name: string | null };
type SearchState = { query: string; results: Organism[] };

const organismLabel = (o: Organism) =>
  o.common_name ? `${o.common_name} (${o.scientific_name})` : o.scientific_name;

type LatLng = { lat: number; lng: number };
type Exif = Record<string, any>;
type Source = 'camera' | 'library';

/* ---------- EXIF helpers (iOS nests values under "{Exif}"/"{GPS}", Android is flat) ---------- */

function parseExifDate(exif?: Exif | null): Date | null {
  const raw =
    exif?.DateTimeOriginal ??
    exif?.['{Exif}']?.DateTimeOriginal ??
    exif?.DateTime ??
    exif?.['{TIFF}']?.DateTime;
  if (typeof raw !== 'string') return null;
  // "2026:11:28 14:03:22"
  const m = raw.match(/^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2}):(\d{2})/);
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
}

function parseExifLocation(exif?: Exif | null): LatLng | null {
  if (!exif) return null;
  const gps = exif['{GPS}'] ?? {};
  const latRaw = exif.GPSLatitude ?? gps.Latitude;
  const lngRaw = exif.GPSLongitude ?? gps.Longitude;
  if (latRaw == null || lngRaw == null) return null;

  let lat = Number(latRaw);
  let lng = Number(lngRaw);
  if (!isFinite(lat) || !isFinite(lng)) return null;

  // some platforms give unsigned values plus a hemisphere reference
  const latRef = exif.GPSLatitudeRef ?? gps.LatitudeRef;
  const lngRef = exif.GPSLongitudeRef ?? gps.LongitudeRef;
  if (latRef === 'S') lat = -Math.abs(lat);
  if (lngRef === 'W') lng = -Math.abs(lng);
  return { lat, lng };
}

/* ---------- form helpers ---------- */

const pad = (n: number) => String(n).padStart(2, '0');

// local time, "YYYY-MM-DD HH:MM"
function toDateTimeInput(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// accepts "YYYY-MM-DD" (noon assumed) or "YYYY-MM-DD HH:MM"
function parseDateTimeInput(text: string): Date | null {
  const m = text.trim().match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?$/);
  if (!m) return null;
  const [y, mo, d, h, mi] = [+m[1], +m[2], +m[3], +(m[4] ?? 12), +(m[5] ?? 0)];
  const date = new Date(y, mo - 1, d, h, mi);
  // reject rollovers such as month 13 or Feb 31
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return date;
}

/* ---------- storage ---------- */

async function uploadPhoto(asset: ImagePicker.ImagePickerAsset, userId: string) {
  if (!asset.base64) throw new Error('Image has no base64 data');

  const ext = asset.mimeType?.split('/')[1] ?? 'jpg';
  const path = `${userId}/${Date.now()}.${ext}`;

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
  const [species, setSpecies] = useState<Organism | null>(null);
  const [speciesQuery, setSpeciesQuery] = useState('');
  const [searchState, setSearchState] = useState<SearchState>({ query: '', results: [] });
  const [description, setDescription] = useState('');
  const [timeText, setTimeText] = useState('');
  const [latText, setLatText] = useState('');
  const [lngText, setLngText] = useState('');

  // derived during render, not synced through an effect
  const q = speciesQuery.replace(/[%,()]/g, ' ').trim(); // strip filter-special characters
  const canSearch = q.length >= 2;
  const searching = canSearch && searchState.query !== q;
  const speciesResults = canSearch && searchState.query === q ? searchState.results : [];

  // debounced species search against the organism table
  useEffect(() => {
    if (q.length < 2) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      const { data, error } = await supabase
        .from('organism')
        .select('scientific_name, common_name')
        .or(`common_name.ilike.%${q}%,scientific_name.ilike.%${q}%`)
        .order('common_name')
        .limit(20);

      if (cancelled) return; // a newer keystroke superseded this request
      if (error) console.error('species search failed:', error);
      setSearchState({ query: q, results: data ?? [] });
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q]);

  const handleResult = async (result: ImagePicker.ImagePickerResult, source: Source) => {
    if (result.canceled) return;
    const picked = result.assets[0];
    console.log('exif:', picked.exif); // check which keys your device returns
    setAsset(picked);

    // prefill from photo metadata; fall back to now / empty coordinates
    setTimeText(toDateTimeInput(parseExifDate(picked.exif) ?? new Date()));
    const loc = parseExifLocation(picked.exif);
    setLatText(loc ? String(loc.lat) : '');
    setLngText(loc ? String(loc.lng) : '');
    setShowAppOptions(true);

    // camera shots rarely carry GPS in EXIF, but the phone is where the photo was taken
    if (!loc && source === 'camera') {
      try {
        const perm = await Location.requestForegroundPermissionsAsync();
        if (!perm.granted) return; // the user can still type coordinates
        const pos = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setLatText(String(pos.coords.latitude));
        setLngText(String(pos.coords.longitude));
      } catch (e) {
        console.warn('location lookup failed:', e);
      }
    }
  };

  const pickImageAsync = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false, // editing re-encodes the image and usually discards EXIF
      quality: 0.8,
      exif: true,
      base64: true,
    });
    handleResult(result, 'library');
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
      allowsEditing: false,
      quality: 0.8,
      exif: true,
      base64: true,
    });
    handleResult(result, 'camera');
  };

  const onReset = () => {
    setAsset(null);
    setShowAppOptions(false);
    setSpecies(null);
    setSpeciesQuery('');
    setSearchState({ query: '', results: [] });
    setDescription('');
    setTimeText('');
    setLatText('');
    setLngText('');
  };

  const onAddSighting = async () => {
    if (!asset || uploading) return;

    // user input validation
    if (!species) {
      alert('Please choose a species.');
      return;
    }

    const sightingTime = parseDateTimeInput(timeText);
    if (!sightingTime) {
      alert('Time must look like YYYY-MM-DD HH:MM.');
      return;
    }

    let coords: LatLng | null = null;
    const latStr = latText.trim();
    const lngStr = lngText.trim();
    if (latStr || lngStr) {
      const lat = Number(latStr);
      const lng = Number(lngStr);
      if (!latStr || !lngStr || !isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
        alert('Enter both latitude (-90 to 90) and longitude (-180 to 180), or leave both empty.');
        return;
      }
      coords = { lat, lng };
    }

    setUploading(true);
    let path: string | null = null;
    try {
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) throw new Error('Not signed in');

      // 1. photo -> storage
      const [uploadedPath, thash] = await Promise.all([
        uploadPhoto(asset, user.id),
        thumbhashFromAsset(asset).catch((e) => {
          console.warn('thumbhash failed:', e);
          return null;
        }),
      ]);
      path = uploadedPath;
      console.log('thumbhash:', thash);

      // 2. row -> sighting (id, created_at, likes come from column defaults)
      const { error: insertError } = await supabase.from('sighting').insert({
        user_id: user.id,
        image_path: path,
        scientific_name: species.scientific_name,
        description: description.trim() || null,
        sighting_time: sightingTime.toISOString(),
        // PostGIS WKT: longitude first, then latitude
        coordinates: coords ? `SRID=4326;POINT(${coords.lng} ${coords.lat})` : null,
        thumbhash: thash
      });
      if (insertError) throw insertError;

      console.log("Thumbhash for sighting ", path, " = ", thash)
      alert('Sighting saved!');
      onReset();
    } catch (e: any) {
      console.error(e);
      // roll back the upload so a failed insert doesn't leave an orphaned file
      if (path) await supabase.storage.from('sighting_upload_photos').remove([path]);
      alert(`Upload failed: ${e.message}`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {showAppOptions ? (
        // POST UPLOAD: sighting details form
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.formContent}
          keyboardShouldPersistTaps="handled"
        >
          <ImageViewer imgSource={PlaceholderImage} selectedImage={asset?.uri} />

          <Text style={styles.label}>Species</Text>
          {species ? (
            <Pressable
              style={[styles.input, styles.selectedRow]}
              onPress={() => {
                setSpecies(null);
                setSpeciesQuery('');
              }}
            >
              <Text style={[styles.inputText, { flex: 1 }]}>{organismLabel(species)}</Text>
              <Text style={styles.placeholder}>Change</Text>
            </Pressable>
          ) : (
            <>
              <TextInput
                style={[styles.input, styles.inputText]}
                value={speciesQuery}
                onChangeText={setSpeciesQuery}
                placeholder="Search by common or scientific name…"
                placeholderTextColor="#777"
                autoCapitalize="none"
                autoCorrect={false}
              />
              {canSearch && (
                <View style={styles.dropdown}>
                  {searching ? (
                    <Text style={[styles.placeholder, styles.dropdownItem]}>Searching…</Text>
                  ) : speciesResults.length === 0 ? (
                    <Text style={[styles.placeholder, styles.dropdownItem]}>No matches</Text>
                  ) : (
                    speciesResults.map((o) => (
                      <Pressable
                        key={o.scientific_name}
                        style={styles.dropdownItem}
                        onPress={() => setSpecies(o)}
                      >
                        <Text style={styles.inputText}>{organismLabel(o)}</Text>
                      </Pressable>
                    ))
                  )}
                </View>
              )}
            </>
          )}

          <Text style={styles.label}>Caption</Text>
          <TextInput
            style={[styles.input, styles.captionInput, styles.inputText]}
            value={description}
            onChangeText={setDescription}
            placeholder="What did you see? Tell us about it!"
            placeholderTextColor="#777"
            multiline
            maxLength={280}
          />

          <Text style={styles.label}>Date and time</Text>
          <TextInput
            style={[styles.input, styles.inputText]}
            value={timeText}
            onChangeText={setTimeText}
            placeholder="YYYY-MM-DD HH:MM"
            placeholderTextColor="#777"
          />

          <Text style={styles.label}>Location</Text>
          <View style={styles.coordRow}>
            <TextInput
              style={[styles.input, styles.inputText, styles.coordInput]}
              value={latText}
              onChangeText={setLatText}
              placeholder="Latitude"
              placeholderTextColor="#777"
              keyboardType="numbers-and-punctuation"
            />
            <TextInput
              style={[styles.input, styles.inputText, styles.coordInput]}
              value={lngText}
              onChangeText={setLngText}
              placeholder="Longitude"
              placeholderTextColor="#777"
              keyboardType="numbers-and-punctuation"
            />
          </View>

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
        // PRE UPLOAD: choose a photo source
        <>
          <View style={styles.imageContainer}>
            <ImageViewer imgSource={PlaceholderImage} selectedImage={asset?.uri} />
          </View>
          <View style={styles.footerContainer}>
            <View style={styles.mainButtonsCol}>
              <Button theme="primary" label="Photo Library" onPress={pickImageAsync} />
              <Button theme="primary" label="Camera" onPress={openCameraAsync} />
            </View>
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
  mainButtonsCol: {
    flexDirection: 'column',
    gap: 12,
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
  coordRow: { flexDirection: 'row', gap: 8 },
  coordInput: { flex: 1 },
  selectedRow: { flexDirection: 'row', alignItems: 'center' },
});

/*
tutorials and docs used: 
- https://medium.com/@YAGNIK09/react-native-file-image-picker-with-expo-documentpicker-imagepicker-camera-2b3699b3db99
- https://docs.expo.dev/versions/latest/sdk/imagepicker/
- https://supabase.com/blog/react-native-storage
- https://github.com/saimon24/react-native-resumable-upload-supabase
- https://dev.to/angojay/from-heavy-to-lightweight-compressing-images-in-expo-for-better-performance-50fa

*/