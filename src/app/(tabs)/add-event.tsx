import React, { useRef, useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Modal, } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import { useRouter } from 'expo-router';
import { FontAwesome6 } from '@react-native-vector-icons/fontawesome6';
import * as Location from 'expo-location';
import { push, ref } from 'firebase/database';

import { auth, db } from '@/services/firebase';

const COLORS = {
  primary: '#FFD84D',
  background: '#FFFDF5',
  orange: '#FFB84D',
  text: '#333333',
  secondary: '#777777',
  input: '#F2F2F2',
  border: '#E8E8E8',
};

const CATEGORIES = [
  'Olahraga',
  'Musik',
  'Kuliner',
  'Komunitas',
  'Edukasi',
  'Lainnya',
];

const DEFAULT_REGION: Region = {
  latitude: -7.7956,
  longitude: 110.3695,
  latitudeDelta: 0.045,
  longitudeDelta: 0.045,
};

export default function AddEventScreen() {
  const router = useRouter();
  const mapRef = useRef<MapView>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [location, setLocation] = useState('');
  const [capacity, setCapacity] = useState('');

  // Koordinat disimpan sebagai teks agar bisa diedit manual.
  const [latitudeInput, setLatitudeInput] = useState('');
  const [longitudeInput, setLongitudeInput] = useState('');

  const [mapVisible, setMapVisible] = useState(false);
  const [mapSearchQuery, setMapSearchQuery] = useState('');
  const [searchingMap, setSearchingMap] = useState(false);
  const [pickedCoordinate, setPickedCoordinate] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [mapRegion, setMapRegion] = useState<Region>(DEFAULT_REGION);

  const [loadingLocation, setLoadingLocation] = useState(false);
  const [saving, setSaving] = useState(false);

  // Membuka peta. Jika koordinat sudah ada, peta diarahkan ke titik tersebut.
  const handleOpenMap = () => {
    const latitude = Number(latitudeInput);
    const longitude = Number(longitudeInput);
    const hasValidCoordinate =
      latitudeInput.trim() !== '' &&
      longitudeInput.trim() !== '' &&
      Number.isFinite(latitude) &&
      Number.isFinite(longitude) &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180;

    if (hasValidCoordinate) {
      setPickedCoordinate({ latitude, longitude });
      setMapRegion({
        latitude,
        longitude,
        latitudeDelta: 0.012,
        longitudeDelta: 0.012,
      });
    } else {
      setPickedCoordinate(null);
      setMapRegion(DEFAULT_REGION);
    }

    setMapVisible(true);
  };

  // Memilih titik dari ketukan peta atau POI.
  const selectMapCoordinate = (coordinate: {
    latitude: number;
    longitude: number;
  }) => {
    setPickedCoordinate(coordinate);
    setLatitudeInput(coordinate.latitude.toFixed(6));
    setLongitudeInput(coordinate.longitude.toFixed(6));
  };

  const handleMapPress = (event: any) => {
    const coordinate = event?.nativeEvent?.coordinate;

    if (
      coordinate &&
      typeof coordinate.latitude === 'number' &&
      typeof coordinate.longitude === 'number'
    ) {
      selectMapCoordinate(coordinate);
    }
  };

  const handlePoiPress = (event: any) => {
    const coordinate = event?.nativeEvent?.coordinate;

    if (coordinate) {
      selectMapCoordinate(coordinate);
    }
  };

  // Mencari nama tempat atau alamat, lalu memusatkan peta ke hasilnya.
  const handleSearchMap = async () => {
    const query = mapSearchQuery.trim();

    if (!query) {
      Alert.alert('Lokasi Belum Diisi', 'Masukkan nama tempat atau alamat yang ingin dicari.');
      return;
    }

    try {
      setSearchingMap(true);
      const results = await Location.geocodeAsync(query);

      if (!results || results.length === 0) {
        Alert.alert(
          'Lokasi Tidak Ditemukan',
          'Coba gunakan nama tempat atau alamat yang lebih lengkap.'
        );
        return;
      }

      const { latitude, longitude } = results[0];
      const coordinate = { latitude, longitude };
      const nextRegion: Region = {
        latitude,
        longitude,
        latitudeDelta: 0.012,
        longitudeDelta: 0.012,
      };

      selectMapCoordinate(coordinate);
      setMapRegion(nextRegion);
      mapRef.current?.animateToRegion(nextRegion, 500);
    } catch (error) {
      console.error('Gagal mencari lokasi pada peta:', error);
      Alert.alert(
        'Pencarian Gagal',
        'Lokasi tidak dapat dicari saat ini. Periksa koneksi internet atau coba kata kunci lain.'
      );
    } finally {
      setSearchingMap(false);
    }
  };

  // Memperbesar atau memperkecil tampilan peta dengan tombol kontrol.
  const handleZoom = (direction: 'in' | 'out') => {
    const factor = direction === 'in' ? 0.5 : 2;
    const minDelta = 0.001;
    const maxDelta = 0.5;

    const nextRegion: Region = {
      ...mapRegion,
      latitudeDelta: Math.min(
        maxDelta,
        Math.max(minDelta, mapRegion.latitudeDelta * factor)
      ),
      longitudeDelta: Math.min(
        maxDelta,
        Math.max(minDelta, mapRegion.longitudeDelta * factor)
      ),
    };

    setMapRegion(nextRegion);
    mapRef.current?.animateToRegion(nextRegion, 250);
  };

  // Setelah titik dipilih, tombol ini cukup menutup peta.
  const handleConfirmMapLocation = () => {
    if (!pickedCoordinate) {
      Alert.alert(
        'Titik Belum Dipilih',
        'Ketuk peta untuk menentukan lokasi event terlebih dahulu.'
      );
      return;
    }

    setMapVisible(false);
  };

  // Memperbarui koordinat jika marker digeser.
  const handleMarkerDragEnd = (event: any) => {
    const { latitude, longitude } = event.nativeEvent.coordinate;
    setPickedCoordinate({ latitude, longitude });
    setLatitudeInput(latitude.toFixed(6));
    setLongitudeInput(longitude.toFixed(6));
  };

  // GPS tetap tersedia sebagai opsi tambahan, bukan satu-satunya cara.
  const handleGetCurrentLocation = async () => {
    try {
      setLoadingLocation(true);

      const { status } =
        await Location.requestForegroundPermissionsAsync();

      if (status !== 'granted') {
        Alert.alert(
          'Izin Lokasi Ditolak',
          'Izinkan akses lokasi perangkat untuk menggunakan fitur ini.'
        );
        return;
      }

      const currentLocation = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const latitude = currentLocation.coords.latitude;
      const longitude = currentLocation.coords.longitude;

      setLatitudeInput(latitude.toFixed(6));
      setLongitudeInput(longitude.toFixed(6));

      Alert.alert(
        'Lokasi Berhasil Diambil',
        'Koordinat perangkat berhasil dimasukkan ke formulir.'
      );
    } catch (error) {
      console.error('Gagal mengambil lokasi:', error);
      Alert.alert(
        'Gagal Mengambil Lokasi',
        'Pastikan GPS perangkat aktif dan coba kembali.'
      );
    } finally {
      setLoadingLocation(false);
    }
  };

  // Menyimpan event ke Firebase.
  const handleAddEvent = async () => {
    if (!auth.currentUser) {
      Alert.alert(
        'Belum Login',
        'Silakan login terlebih dahulu untuk menambahkan event.',
        [
          {
            text: 'Login',
            onPress: () => router.replace('/(auth)/login'),
          },
        ]
      );
      return;
    }

    if (
      !title.trim() ||
      !category ||
      !description.trim() ||
      !date.trim() ||
      !time.trim() ||
      !location.trim() ||
      !capacity.trim() ||
      !latitudeInput.trim() ||
      !longitudeInput.trim()
    ) {
      Alert.alert(
        'Data Belum Lengkap',
        'Silakan lengkapi seluruh informasi event, termasuk koordinat lokasinya.'
      );
      return;
    }

    // Validasi tanggal YYYY-MM-DD.
    const dateMatch = date.match(/^(\d{4})-(\d{2})-(\d{2})$/);

    if (!dateMatch) {
      Alert.alert(
        'Format Tanggal Tidak Valid',
        'Gunakan format YYYY-MM-DD, contohnya 2026-12-20.'
      );
      return;
    }

    const year = Number(dateMatch[1]);
    const month = Number(dateMatch[2]);
    const day = Number(dateMatch[3]);
    const parsedDate = new Date(year, month - 1, day);

    if (
      parsedDate.getFullYear() !== year ||
      parsedDate.getMonth() !== month - 1 ||
      parsedDate.getDate() !== day
    ) {
      Alert.alert('Tanggal Tidak Valid', 'Periksa kembali tanggal event.');
      return;
    }

    // Validasi waktu HH:mm.
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      Alert.alert(
        'Format Waktu Tidak Valid',
        'Gunakan format 24 jam HH:mm, contohnya 08:30.'
      );
      return;
    }

    const eventCapacity = Number(capacity);

    if (!Number.isInteger(eventCapacity) || eventCapacity <= 0) {
      Alert.alert(
        'Kapasitas Tidak Valid',
        'Kapasitas peserta harus berupa bilangan bulat lebih dari 0.'
      );
      return;
    }

    // Konversi input koordinat menjadi angka dan validasi rentangnya.
    const latitude = Number(latitudeInput);
    const longitude = Number(longitudeInput);

    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      Alert.alert(
        'Koordinat Tidak Valid',
        'Latitude harus berada pada rentang -90 sampai 90 dan longitude -180 sampai 180.'
      );
      return;
    }

    try {
      setSaving(true);

      const eventData = {
        title: title.trim(),
        category,
        description: description.trim(),
        date,
        time,
        location: location.trim(),
        latitude,
        longitude,
        capacity: eventCapacity,
        createdBy: auth.currentUser.uid,
        createdAt: Date.now(),
      };

      const newEventRef = await push(ref(db, 'events'), eventData);

      Alert.alert(
        'Event Berhasil Ditambahkan!',
        'Event kamu sudah tersimpan di Asyikin.',
        [
          {
            text: 'Ke Beranda',
            onPress: () => {
              router.replace('/(tabs)');
            },
          },
        ]
      );

      setTitle('');
      setCategory('');
      setDescription('');
      setDate('');
      setTime('');
      setLocation('');
      setCapacity('');
      setLatitudeInput('');
      setLongitudeInput('');
    } catch (error) {
      console.error('Gagal menyimpan event:', error);
      Alert.alert(
        'Gagal Menambahkan Event',
        'Terjadi kesalahan saat menyimpan data. Silakan coba kembali.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerTitle}>Buat Event</Text>
            <Text style={styles.headerSubtitle}>
              Ajak orang lain untuk seru-seruan bersama!
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <FontAwesome6
              name="calendar-plus"
              size={23}
              color={COLORS.text}
              iconStyle="solid"
            />
          </View>
        </View>

        {/* Informasi Event */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informasi Event</Text>

          <Text style={styles.label}>Nama Event *</Text>
          <TextInput
            style={styles.input}
            placeholder="Contoh: Fun Run Yogyakarta"
            placeholderTextColor="#AAAAAA"
            value={title}
            onChangeText={setTitle}
          />

          <Text style={styles.label}>Kategori Event *</Text>
          <View style={styles.categoryContainer}>
            {CATEGORIES.map((item) => (
              <TouchableOpacity
                key={item}
                style={[
                  styles.categoryChip,
                  category === item && styles.categoryChipActive,
                ]}
                onPress={() => setCategory(item)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    category === item && styles.categoryTextActive,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Deskripsi Event *</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Ceritakan informasi mengenai event ini..."
            placeholderTextColor="#AAAAAA"
            multiline
            textAlignVertical="top"
            value={description}
            onChangeText={setDescription}
          />
        </View>

        {/* Waktu dan Tempat */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Waktu dan Tempat</Text>

          <Text style={styles.label}>Tanggal Event *</Text>
          <View style={styles.inputWithIcon}>
            <FontAwesome6
              name="calendar"
              size={16}
              color={COLORS.secondary}
              iconStyle="regular"
            />
            <TextInput
              style={styles.iconInput}
              placeholder="YYYY-MM-DD (contoh: 2026-12-20)"
              placeholderTextColor="#AAAAAA"
              value={date}
              onChangeText={setDate}
              keyboardType="numbers-and-punctuation"
            />
          </View>

          <Text style={styles.label}>Waktu Event *</Text>
          <View style={styles.inputWithIcon}>
            <FontAwesome6
              name="clock"
              size={16}
              color={COLORS.secondary}
              iconStyle="regular"
            />
            <TextInput
              style={styles.iconInput}
              placeholder="HH:mm (contoh: 08:30)"
              placeholderTextColor="#AAAAAA"
              value={time}
              onChangeText={setTime}
              keyboardType="numbers-and-punctuation"
            />
          </View>

          <Text style={styles.label}>Lokasi Event *</Text>
          <TextInput
            style={styles.input}
            placeholder="Nama tempat atau alamat event"
            placeholderTextColor="#AAAAAA"
            value={location}
            onChangeText={setLocation}
          />
          <Text style={styles.helperText}>
            Isi nama tempat atau alamat agar peserta mudah mengenali lokasi event.
          </Text>

          <Text style={styles.label}>Titik Koordinat Event *</Text>
          <TouchableOpacity
            style={styles.locationButton}
            onPress={handleOpenMap}
          >
            <FontAwesome6
              name="map-location-dot"
              size={17}
              color={COLORS.text}
              iconStyle="solid"
            />
            <Text style={styles.locationButtonText}>Pilih Titik di Peta</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.currentLocationButton}
            onPress={handleGetCurrentLocation}
            disabled={loadingLocation}
          >
            {loadingLocation ? (
              <ActivityIndicator color={COLORS.text} />
            ) : (
              <FontAwesome6
                name="location-crosshairs"
                size={16}
                color={COLORS.text}
                iconStyle="solid"
              />
            )}
            <Text style={styles.currentLocationButtonText}>
              {loadingLocation
                ? 'Mengambil Lokasi...'
                : 'Gunakan Lokasi Saat Ini'}
            </Text>
          </TouchableOpacity>

          <Text style={styles.coordinateHint}>Atau masukkan koordinat secara manual:</Text>

          <View style={styles.coordinateInputRow}>
            <View style={styles.coordinateInputColumn}>
              <Text style={styles.coordinateLabel}>Latitude *</Text>
              <TextInput
                style={styles.input}
                placeholder="-7.795600"
                placeholderTextColor="#AAAAAA"
                value={latitudeInput}
                onChangeText={setLatitudeInput}
                keyboardType="numbers-and-punctuation"
                autoCapitalize="none"
              />
            </View>

            <View style={styles.coordinateInputColumn}>
              <Text style={styles.coordinateLabel}>Longitude *</Text>
              <TextInput
                style={styles.input}
                placeholder="110.369500"
                placeholderTextColor="#AAAAAA"
                value={longitudeInput}
                onChangeText={setLongitudeInput}
                keyboardType="numbers-and-punctuation"
                autoCapitalize="none"
              />
            </View>
          </View>

          {latitudeInput.trim() !== '' && longitudeInput.trim() !== '' && (
            <View style={styles.coordinateBox}>
              <FontAwesome6
                name="circle-check"
                size={15}
                color="#4D9B62"
                iconStyle="solid"
              />
              <View style={styles.coordinateTextContainer}>
                <Text style={styles.coordinateTitle}>
                  Koordinat telah diisi
                </Text>
                <Text style={styles.coordinateText}>
                  Latitude: {latitudeInput}
                </Text>
                <Text style={styles.coordinateText}>
                  Longitude: {longitudeInput}
                </Text>
              </View>
            </View>
          )}

          <Text style={styles.helperText}>
            Titik koordinat inilah yang akan digunakan untuk menampilkan marker
            event pada peta Explore. Kamu tidak harus berada di lokasi event.
          </Text>
        </View>

        {/* Kapasitas */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Kapasitas Peserta</Text>

          <Text style={styles.label}>Jumlah Maksimal Peserta *</Text>
          <View style={styles.inputWithIcon}>
            <FontAwesome6
              name="users"
              size={16}
              color={COLORS.secondary}
              iconStyle="solid"
            />
            <TextInput
              style={styles.iconInput}
              placeholder="Contoh: 30"
              placeholderTextColor="#AAAAAA"
              value={capacity}
              onChangeText={setCapacity}
              keyboardType="number-pad"
            />
          </View>
        </View>

        {/* Tombol Simpan */}
        <TouchableOpacity
          style={[
            styles.submitButton,
            saving && styles.submitButtonDisabled,
          ]}
          onPress={handleAddEvent}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color={COLORS.text} />
          ) : (
            <>
              <FontAwesome6
                name="plus"
                size={16}
                color={COLORS.text}
                iconStyle="solid"
              />
              <Text style={styles.submitButtonText}>Buat Event</Text>
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.footerText}>
          Pastikan informasi event sudah benar sebelum disimpan.
        </Text>
      </ScrollView>

      {/* Modal pemilihan titik koordinat */}
      <Modal
        visible={mapVisible}
        animationType="slide"
        onRequestClose={() => setMapVisible(false)}
      >
        <View style={styles.mapModalContainer}>
          <View style={styles.mapModalHeader}>
            <TouchableOpacity
              style={styles.closeMapButton}
              onPress={() => setMapVisible(false)}
            >
              <FontAwesome6
                name="xmark"
                size={19}
                color={COLORS.text}
                iconStyle="solid"
              />
            </TouchableOpacity>

            <View style={styles.mapModalTitleContainer}>
              <Text style={styles.mapModalTitle}>Pilih Lokasi Event</Text>
              <Text style={styles.mapModalSubtitle}>
                Ketuk peta untuk menempatkan pin.
              </Text>
            </View>
          </View>

          <View style={styles.mapSearchContainer}>
            <View style={styles.mapSearchInputWrapper}>
              <FontAwesome6
                name="magnifying-glass"
                size={16}
                color={COLORS.secondary}
                iconStyle="solid"
              />
              <TextInput
                style={styles.mapSearchInput}
                placeholder="Cari nama tempat atau alamat..."
                placeholderTextColor="#999999"
                value={mapSearchQuery}
                onChangeText={setMapSearchQuery}
                returnKeyType="search"
                onSubmitEditing={handleSearchMap}
              />
              {mapSearchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setMapSearchQuery('')}>
                  <FontAwesome6
                    name="xmark"
                    size={15}
                    color={COLORS.secondary}
                    iconStyle="solid"
                  />
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity
              style={styles.mapSearchButton}
              onPress={handleSearchMap}
              disabled={searchingMap}
            >
              {searchingMap ? (
                <ActivityIndicator size="small" color={COLORS.text} />
              ) : (
                <FontAwesome6
                  name="magnifying-glass"
                  size={16}
                  color={COLORS.text}
                  iconStyle="solid"
                />
              )}
            </TouchableOpacity>
          </View>

          <MapView
            ref={mapRef}
            style={styles.map}
            provider={PROVIDER_GOOGLE}
            initialRegion={mapRegion}
            onRegionChangeComplete={setMapRegion}
            onPress={handleMapPress}
            onLongPress={handleMapPress}
            onPoiClick={handlePoiPress}
            moveOnMarkerPress={false}
            scrollEnabled
            zoomEnabled
            rotateEnabled
            pitchEnabled
            toolbarEnabled={false}
          >
            {pickedCoordinate && (
              <Marker
                coordinate={pickedCoordinate}
                title="Lokasi Event"
                description="Titik event yang dipilih"
                pinColor="#E53935"
                draggable
                onDragEnd={handleMarkerDragEnd}
              />
            )}
          </MapView>

          <View style={styles.zoomControls}>
            <TouchableOpacity
              style={styles.zoomButton}
              onPress={() => handleZoom('in')}
              accessibilityRole="button"
              accessibilityLabel="Perbesar peta"
            >
              <FontAwesome6
                name="plus"
                size={17}
                color={COLORS.text}
                iconStyle="solid"
              />
            </TouchableOpacity>
            <View style={styles.zoomDivider} />
            <TouchableOpacity
              style={styles.zoomButton}
              onPress={() => handleZoom('out')}
              accessibilityRole="button"
              accessibilityLabel="Perkecil peta"
            >
              <FontAwesome6
                name="minus"
                size={17}
                color={COLORS.text}
                iconStyle="solid"
              />
            </TouchableOpacity>
          </View>

          <View style={styles.mapBottomPanel}>
            {pickedCoordinate ? (
              <View style={styles.mapCoordinateSummary}>
                <FontAwesome6
                  name="location-dot"
                  size={18}
                  color="#E87916"
                  iconStyle="solid"
                />
                <View style={styles.mapCoordinateText}>
                  <Text style={styles.mapCoordinateTitle}>
                    Titik lokasi dipilih
                  </Text>
                  <Text style={styles.mapCoordinateValue}>
                    {pickedCoordinate.latitude.toFixed(6)},{' '}
                    {pickedCoordinate.longitude.toFixed(6)}
                  </Text>
                </View>
              </View>
            ) : (
              <Text style={styles.mapInstruction}>
                Geser peta ke lokasi yang diinginkan, lalu ketuk titik tersebut.
              </Text>
            )}

            <TouchableOpacity
              style={[
                styles.confirmMapButton,
                !pickedCoordinate && styles.confirmMapButtonDisabled,
              ]}
              onPress={handleConfirmMapLocation}
              disabled={!pickedCoordinate}
            >
              <FontAwesome6
                name="check"
                size={16}
                color={COLORS.text}
                iconStyle="solid"
              />
              <Text style={styles.confirmMapButtonText}>
                Gunakan Titik Ini
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 35,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
  },
  headerTitle: {
    fontSize: 25,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  headerSubtitle: {
    fontSize: 13,
    color: COLORS.secondary,
    marginTop: 5,
  },
  headerIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: COLORS.text,
    marginBottom: 18,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 9,
    marginTop: 15,
  },
  input: {
    backgroundColor: COLORS.input,
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 14,
    fontSize: 13,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  textArea: {
    minHeight: 110,
    paddingTop: 14,
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: COLORS.input,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  categoryChipActive: {
    backgroundColor: '#FFF1BD',
    borderColor: COLORS.primary,
  },
  categoryText: {
    fontSize: 12,
    color: COLORS.secondary,
    fontWeight: '500',
  },
  categoryTextActive: {
    color: COLORS.text,
    fontWeight: 'bold',
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.input,
    borderRadius: 12,
    paddingHorizontal: 15,
    minHeight: 49,
    gap: 12,
  },
  iconInput: {
    flex: 1,
    paddingVertical: 13,
    fontSize: 13,
    color: COLORS.text,
  },
  locationButton: {
    minHeight: 48,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 2,
  },
  locationButtonText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  currentLocationButton: {
    minHeight: 44,
    backgroundColor: '#FFF1BD',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 10,
  },
  currentLocationButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.text,
  },
  coordinateHint: {
    fontSize: 12,
    color: COLORS.text,
    fontWeight: '600',
    marginTop: 18,
    marginBottom: 5,
  },
  coordinateInputRow: {
    flexDirection: 'row',
    gap: 10,
  },
  coordinateInputColumn: {
    flex: 1,
  },
  coordinateLabel: {
    fontSize: 11,
    color: COLORS.secondary,
    marginBottom: 7,
    marginTop: 10,
  },
  coordinateBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#EAF4E5',
    borderRadius: 12,
    padding: 13,
    marginTop: 12,
  },
  coordinateTextContainer: {
    flex: 1,
  },
  coordinateTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#397B4B',
    marginBottom: 5,
  },
  coordinateText: {
    fontSize: 12,
    color: COLORS.text,
    marginTop: 2,
  },
  helperText: {
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 9,
    lineHeight: 17,
  },
  submitButton: {
    minHeight: 52,
    backgroundColor: COLORS.primary,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 3,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    fontSize: 15,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  footerText: {
    textAlign: 'center',
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 14,
  },
  mapModalContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  mapModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: Platform.OS === 'ios' ? 55 : 38,
    paddingBottom: 15,
    gap: 13,
  },
  closeMapButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.input,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapModalTitleContainer: {
    flex: 1,
  },
  mapModalTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  mapModalSubtitle: {
    fontSize: 12,
    color: COLORS.secondary,
    marginTop: 3,
  },
  map: {
    flex: 1,
  },
  mapSearchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingBottom: 12,
    backgroundColor: COLORS.background,
  },
  mapSearchInputWrapper: {
    flex: 1,
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  mapSearchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.text,
  },
  mapSearchButton: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: COLORS.primary,
  },
  zoomControls: {
    position: 'absolute',
    right: 16,
    top: 105,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 4,
  },
  zoomButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: 8,
  },
  mapBottomPanel: {
    padding: 18,
    backgroundColor: COLORS.background,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  mapCoordinateSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 13,
  },
  mapCoordinateText: {
    flex: 1,
  },
  mapCoordinateTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  mapCoordinateValue: {
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 3,
  },
  mapInstruction: {
    fontSize: 12,
    color: COLORS.secondary,
    marginBottom: 13,
    lineHeight: 18,
  },
  confirmMapButton: {
    minHeight: 49,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  confirmMapButtonDisabled: {
    opacity: 0.45,
  },
  confirmMapButtonText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: COLORS.text,
  },
});
