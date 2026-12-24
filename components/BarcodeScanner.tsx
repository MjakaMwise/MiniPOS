import { CameraView, useCameraPermissions, type BarcodeType } from 'expo-camera';
import { useRef, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CloseIcon } from '@/components/icons';
import { Button } from '@/components/ui';
import { makeStyles } from '@/hooks/useTheme';
import { useTranslation } from '@/hooks/useTranslation';

// The codes that are printed on goods in shops
const BARCODE_TYPES: BarcodeType[] = ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'itf14'];

interface ScannerProps {
  onScan: (barcode: string) => void;
  onClose: () => void;
}

/** Shows the camera until it has read one barcode. */
export function BarcodeScanner({ onScan, onClose }: ScannerProps) {
  const styles = useStyles();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const [permission, askPermission] = useCameraPermissions();
  const [failed, setFailed] = useState(false);
  const [refused, setRefused] = useState(false);
  const scanned = useRef(false);

  const handleAllow = () =>
    askPermission()
      .then(({ granted }) => setRefused(!granted))
      .catch(() => setFailed(true));
  const canAsk = !failed && !refused && permission?.canAskAgain;

  // The camera reports the same code many times a second
  const handleScan = (barcode: string) => {
    if (scanned.current || !barcode) return;
    scanned.current = true;
    onScan(barcode);
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={styles.header}>
          <Text style={styles.title}>{t('scanBarcode')}</Text>
          <Pressable
            onPress={onClose}
            style={styles.close}
            accessibilityRole="button"
            accessibilityLabel={t('close')}
          >
            <CloseIcon width={22} height={22} color="#FFFFFF" />
          </Pressable>
        </View>
        {permission?.granted && !failed ? (
          <>
            <CameraView
              style={styles.camera}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: BARCODE_TYPES }}
              onBarcodeScanned={({ data }) => handleScan(data)}
              onMountError={() => setFailed(true)}
            />
            <Text style={styles.text}>{t('scanHint')}</Text>
          </>
        ) : permission ? (
          <View style={styles.center}>
            <Text style={styles.text}>
              {failed ? t('cameraFailed') : canAsk ? t('cameraNeeded') : t('cameraBlocked')}
            </Text>
            {canAsk ? (
              <Button title={t('allowCamera')} onPress={handleAllow} />
            ) : (
              <Button title={t('close')} onPress={onClose} />
            )}
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

// Dark in both themes, like a camera
const useStyles = makeStyles(() => ({
  screen: { flex: 1, backgroundColor: '#000000' },
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 10 },
  title: { flex: 1, fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  close: { width: 44, height: 56, justifyContent: 'center', alignItems: 'center' },
  camera: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  text: { fontSize: 16, lineHeight: 24, color: '#FFFFFF', textAlign: 'center', padding: 20 },
}));
