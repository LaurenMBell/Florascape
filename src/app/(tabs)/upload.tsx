import * as ImagePicker from 'expo-image-picker';
import * as Linking from 'expo-linking';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import Ionicons from '@expo/vector-icons/Ionicons';
import { decode } from 'base64-arraybuffer';
import { supabase } from '@/lib/supabase';
import Screen from '@/components/screen';
import { colors, radius, spacing, typography } from '@/constants/theme';

const BUCKET = 'sighting_upload_photos';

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
    .from(BUCKET)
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

    // ---- validate before touching the network ----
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
      path = await uploadPhoto(asset, user.id);

      // 2. row -> sighting (id, created_at, likes come from column defaults)
      const { error: insertError } = await supabase.from('sighting').insert({
        user_id: user.id,
        image_path: path,
        scientific_name: species.scientific_name,
        description: description.trim() || null,
        sighting_time: sightingTime.toISOString(),
        // PostGIS WKT: longitude first, then latitude
        coordinates: coords ? `SRID=4326;POINT(${coords.lng} ${coords.lat})` : null,
      });
      if (insertError) throw insertError;

      alert('Sighting saved!');
      onReset();
    } catch (e: any) {
      console.error(e);
      // roll back the upload so a failed insert doesn't leave an orphaned file
      if (path) await supabase.storage.from(BUCKET).remove([path]);
      alert(`Upload failed: ${e.message}`);
    } finally {
      setUploading(false);
    }
  };

  return (
    <Screen>
      {showAppOptions ? (
        // POST UPLOAD: sighting details form
        <ScrollView
          contentContainerStyle={styles.formContent}
          keyboardShouldPersistTaps="handled"
        >
          {asset ? (
            <Image source={{ uri: asset.uri }} style={styles.photo} contentFit="cover" />
          ) : null}

          <View style={styles.formCard}>
            {/* Species */}
            <Text style={styles.label}>Species</Text>
            {species ? (
              <Pressable
                style={[styles.input, styles.selectedRow]}
                onPress={() => {
                  setSpecies(null);
                  setSpeciesQuery('');
                }}
              >
                <View style={styles.speciesPill}>
                  <Ionicons name="leaf" size={14} color={colors.primary} />
                  <Text style={styles.speciesName} numberOfLines={1}>
                    {species.common_name ?? species.scientific_name}
                  </Text>
                </View>
                {species.common_name ? (
                  <Text style={styles.scientificName} numberOfLines={1}>
                    {species.scientific_name}
                  </Text>
                ) : (
                  <View style={{ flex: 1 }} />
                )}
                <Text style={styles.changeText}>Change</Text>
              </Pressable>
            ) : (
              <>
                <View style={[styles.input, styles.searchRow]}>
                  <Ionicons name="search" size={18} color={colors.textMuted} />
                  <TextInput
                    style={[styles.inputText, { flex: 1 }]}
                    value={speciesQuery}
                    onChangeText={setSpeciesQuery}
                    placeholder="Search by common or scientific name…"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                </View>
                {canSearch && (
                  <View style={styles.dropdown}>
                    {searching ? (
                      <Text style={[styles.mutedText, styles.dropdownItem]}>Searching…</Text>
                    ) : speciesResults.length === 0 ? (
                      <Text style={[styles.mutedText, styles.dropdownItem]}>No matches</Text>
                    ) : (
                      speciesResults.map((o, i) => (
                        <Pressable
                          key={o.scientific_name}
                          style={({ pressed }) => [
                            styles.dropdownItem,
                            i > 0 && styles.dropdownDivider,
                            pressed && styles.dropdownPressed,
                          ]}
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

            {/* Caption */}
            <Text style={styles.label}>Caption</Text>
            <TextInput
              style={[styles.input, styles.inputText, styles.captionInput]}
              value={description}
              onChangeText={setDescription}
              placeholder="What did you see? Tell us about it!"
              placeholderTextColor={colors.textMuted}
              multiline
              maxLength={280}
            />

            {/* Date and time */}
            <Text style={styles.label}>Date and time</Text>
            <TextInput
              style={[styles.input, styles.inputText]}
              value={timeText}
              onChangeText={setTimeText}
              placeholder="YYYY-MM-DD HH:MM"
              placeholderTextColor={colors.textMuted}
            />

            {/* Location */}
            <Text style={styles.label}>Location</Text>
            <View style={styles.coordRow}>
              <TextInput
                style={[styles.input, styles.inputText, styles.coordInput]}
                value={latText}
                onChangeText={setLatText}
                placeholder="Latitude"
                placeholderTextColor={colors.textMuted}
                keyboardType="numbers-and-punctuation"
              />
              <TextInput
                style={[styles.input, styles.inputText, styles.coordInput]}
                value={lngText}
                onChangeText={setLngText}
                placeholder="Longitude"
                placeholderTextColor={colors.textMuted}
                keyboardType="numbers-and-punctuation"
              />
            </View>
            <Text style={styles.hint}>Filled in from your photo when it has location data.</Text>
          </View>

          {/* Actions */}
          <View style={styles.buttonRow}>
            <Pressable
              onPress={onReset}
              disabled={uploading}
              accessibilityRole="button"
              accessibilityLabel="Start over"
              style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            >
              <Ionicons name="refresh" size={22} color={colors.primaryDark} />
            </Pressable>

            <Pressable
              onPress={onAddSighting}
              disabled={uploading}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.button,
                styles.primaryButton,
                (pressed || uploading) && styles.pressed,
              ]}
            >
              {uploading ? (
                <ActivityIndicator color={colors.onPrimary} />
              ) : (
                <>
                  <Ionicons name="add" size={22} color={colors.onPrimary} />
                  <Text style={styles.primaryButtonText}>Add sighting</Text>
                </>
              )}
            </Pressable>
          </View>
        </ScrollView>
      ) : (
        // PRE UPLOAD: choose a photo source
        <View style={styles.pickScreen}>
          <View style={styles.pickContent}>
            <View style={styles.previewCard}>
              <View style={styles.dropzone}>
                <Ionicons name="leaf-outline" size={48} color={colors.primary} />
                <Text style={styles.title}>Upload a sighting</Text>
                <Text style={styles.subtitle}>Take a photo or choose one from your library</Text>
              </View>
            </View>

            <View style={styles.buttonRow}>
              <Pressable
                onPress={pickImageAsync}
                accessibilityRole="button"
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
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.button,
                  styles.primaryButton,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons name="camera-outline" size={20} color={colors.onPrimary} />
                <Text style={styles.primaryButtonText}>Camera</Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  /* ---------- pick screen ---------- */
  pickScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  pickContent: {
    width: '100%',
    maxWidth: 420, // keeps it phone-sized on web
    gap: spacing.lg,
  },
  previewCard: {
    width: '100%',
    aspectRatio: 3 / 4,
    padding: spacing.lg,
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.md,
  },
  dropzone: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    borderRadius: radius.md,
  },
  title: typography.username,
  subtitle: { ...typography.caption, textAlign: 'center' },

  /* ---------- form ---------- */
  formContent: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    padding: spacing.lg,
    paddingBottom: spacing.xl * 2,
    gap: spacing.lg,
  },
  photo: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: radius.md,
  },
  formCard: {
    padding: spacing.lg,
    gap: spacing.sm,
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.md,
  },
  label: { ...typography.username, marginTop: spacing.sm },
  input: {
    backgroundColor: colors.white,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.primaryTint,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
  },
  inputText: { ...typography.body, lineHeight: undefined },
  mutedText: { ...typography.body, color: colors.textMuted },
  hint: typography.caption,
  captionInput: { minHeight: 80, textAlignVertical: 'top' },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  coordRow: { flexDirection: 'row', gap: spacing.sm },
  coordInput: { flex: 1 },

  // species search results
  dropdown: {
    backgroundColor: colors.white,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.primaryTint,
    overflow: 'hidden',
  },
  dropdownItem: { paddingHorizontal: spacing.md, paddingVertical: spacing.md },
  dropdownDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.primaryTint },
  dropdownPressed: { backgroundColor: colors.primarySoft },

  // chosen species, same look as the feed's species pill
  selectedRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  speciesPill: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  speciesName: { ...typography.species, flexShrink: 1 },
  scientificName: { ...typography.scientificName, flex: 1 },
  changeText: { ...typography.body, color: colors.primary, fontWeight: '600' },

  /* ---------- buttons ---------- */
  buttonRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  button: {
    flex: 1,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.pill,
  },
  iconButton: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
  },
  primaryButton: { backgroundColor: colors.primary },
  secondaryButton: { backgroundColor: colors.primarySoft },
  primaryButtonText: { fontSize: 16, fontWeight: '600', color: colors.onPrimary },
  secondaryButtonText: { fontSize: 16, fontWeight: '600', color: colors.primaryDark },
  pressed: { opacity: 0.8 },
});

/*
tutorials and docs used:
- https://medium.com/@YAGNIK09/react-native-file-image-picker-with-expo-documentpicker-imagepicker-camera-2b3699b3db99
- https://docs.expo.dev/versions/latest/sdk/imagepicker/
- https://supabase.com/blog/react-native-storage
- https://github.com/saimon24/react-native-resumable-upload-supabase
*/