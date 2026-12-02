import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Platform, StyleSheet, View, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Linking from "expo-linking";
import { supabase } from '@/lib/supabase';
import { decode } from 'base64-arraybuffer';

import Button from '@/components/buttons/button';
import ImageViewer from '@/components/image-viewer';

import CircleButton from '@/components/buttons/circle-button';
import IconButton from '@/components/buttons/icon-button';


const PlaceholderImage = require('@/assets/images/upload_default.png');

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
  const [asset, setAsset] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [showAppOptions, setShowAppOptions] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleResult = async (result: ImagePicker.ImagePickerResult) => {
    if (!result.canceled) {
      setAsset(result.assets[0]);
      setShowAppOptions(true);
    }
  };

  const pickImageAsync = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      allowsMultipleSelection: true,
      quality: .8, //
      exif: true, // photo metadata
      base64: true,
      selectionLimit: 5,
      shouldDownloadFromNetwork: true,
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
      allowsMultipleSelection: true,
      quality: .8, //
      exif: true, // photo metadata
      base64: true,
      selectionLimit: 5,
      shouldDownloadFromNetwork: true,
    });
    handleResult(result);
  };

  const onReset = () => {
    setAsset(null);
    setShowAppOptions(false);
  };

  const onAddSighting = async () => {
    if (!asset || uploading) return;
    setUploading(true);
    try {
      const photoPath = await uploadPhoto(asset);
      alert('Successful sighting upload!'); 
      console.log('uploaded:', photoPath);
      onReset();

    } catch (e: any) {
      console.error(e);
      alert(`Upload failed: ${e.message}`);
    } finally {
      setUploading(false);
    }
  };


  return (
    // POST UPLOAD OPTIONS
    <SafeAreaView style={styles.container}>
      <View style={styles.imageContainer}>
        <ImageViewer imgSource={PlaceholderImage} selectedImage={asset?.uri} />
      </View>
      {showAppOptions ? (
        <View style={styles.footerContainer}>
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
        </View>
      ) : (
        // PRE UPLOAD OPTIONS
        <View style={styles.footerContainer}>
          <View style={styles.mainButtonsRow}>
            <Button theme="primary" label="Photo Library" onPress={pickImageAsync} />
            <Button theme="primary" label="Camera" onPress={openCameraAsync} />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#245809',
    alignItems: "center",
    justifyContent: "center",
  },
  text : {
    fontSize: 25,
    color: '#fff'
  },
  button : {
    fontSize: 20
  },
  imageContainer: {
    flex: 1,
    paddingTop: Platform.select({ web: 96, default: 20 }),
  },
  image: {
    width: 320,
    height: 440,
    borderRadius: 18,
  },
  footerContainer: {
    flex: 1 / 3,
    alignItems: 'center',
  },
  optionsRow: {
  alignItems: 'center',
  flexDirection: 'row',
  },
  mainButtonsRow: {

  }
});

/*
tutorials and docs used: 
- https://medium.com/@YAGNIK09/react-native-file-image-picker-with-expo-documentpicker-imagepicker-camera-2b3699b3db99
- https://docs.expo.dev/versions/latest/sdk/imagepicker/
- https://supabase.com/blog/react-native-storage
- https://github.com/saimon24/react-native-resumable-upload-supabase
*/