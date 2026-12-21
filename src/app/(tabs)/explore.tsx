
import React, { useEffect, useState, useRef } from 'react';
import {View,Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import {FontAwesome6} from '@react-native-vector-icons/fontawesome6';
import { onValue, ref } from 'firebase/database';
import { auth, db } from '@/services/firebase';
import { Event } from '@/types/event';

const COLORS = {
  primary: '#FFD84D',
  background: '#FFFDF5',
  white: '#FFFFFF',
  text: '#333333',
  secondary: '#888888',
  softYellow: '#FFF1BD',
};

const DEFAULT_REGION = {
  latitude: -7.770,
  longitude: 110.377,
  latitudeDelta: 0.04,
  longitudeDelta: 0.04,
};

export default function ExploreScreen() {
  const router = useRouter();
  const mapRef = useRef<MapView>(null);

  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [userLocation, setUserLocation] =
    useState<Location.LocationObjectCoords | null>(null);
  const [loading, setLoading] = useState(true);
  const [locationLoading, setLocationLoading] = useState(false);

  // Mengambil data event dari Firebase
  useEffect(() => {
    const eventsRef = ref(db, 'events');

    const unsubscribe = onValue(
      eventsRef,
      (snapshot) => {
        const data = snapshot.val();

        if (data) {
          const eventList: Event[] = Object.entries(data).map(
            ([id, value]) => ({
              ...(value as Omit<Event, 'id'>),
              id,
            })
          );

          setEvents(
            eventList.filter(
              (event) =>
                Number.isFinite(Number(event.latitude)) &&
                Number.isFinite(Number(event.longitude)) &&
                Number(event.latitude) >= -90 &&
                Number(event.latitude) <= 90 &&
                Number(event.longitude) >= -180 &&
                Number(event.longitude) <= 180
            )
          );
        } else {
          setEvents([]);
        }

        setLoading(false);
      },
      (error) => {
        console.log('Gagal mengambil event:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Meminta izin dan mengambil lokasi pengguna
  const getUserLocation = async () => {
    try {
      setLocationLoading(true);

      const { status } =
        await Location.requestForegroundPermissionsAsync();

      if (status !== 'granted') {
        Alert.alert(
          'Izin Lokasi',
          'Aktifkan izin lokasi agar Asyikin dapat menunjukkan posisi kamu.'
        );
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const coords = location.coords;
      setUserLocation(coords);

      mapRef.current?.animateToRegion(
        {
          latitude: coords.latitude,
          longitude: coords.longitude,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015,
        },
        800
      );
    } catch (error) {
      console.log('Gagal mendapatkan lokasi:', error);

      Alert.alert(
        'Lokasi Tidak Tersedia',
        'Tidak dapat mengambil lokasi saat ini. Pastikan GPS aktif.'
      );
    } finally {
      setLocationLoading(false);
    }
  };

  // Mengarahkan peta ke lokasi pengguna
  const handleMyLocation = () => {
    if (userLocation) {
      mapRef.current?.animateToRegion(
        {
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015,
        },
        800
      );
    } else {
      getUserLocation();
    }
  };

  // Format tanggal event
  const formatDate = (date: string) => {
    if (!date) return 'Tanggal belum tersedia';

    const parsedDate = new Date(`${date}T00:00:00`);

    if (isNaN(parsedDate.getTime())) return date;

    return parsedDate.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  // Membuka detail event
  const openEventDetail = (id: string) => {
    router.push(`/event/${id}`);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Explore</Text>
          <Text style={styles.subtitle}>
            Temukan event menarik di sekitarmu
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <FontAwesome6 
          name="map-location-dot"
            size={21}
            color={COLORS.text}
          />
        </View>
      </View>

      {/* Peta */}
      <View style={styles.mapContainer}>
        <MapView
          ref={mapRef}
          provider={PROVIDER_GOOGLE}
          style={styles.map}
          initialRegion={DEFAULT_REGION}
          showsUserLocation={!!userLocation}
          showsMyLocationButton={false}
          onPress={() => setSelectedEvent(null)}
        >
          {events.map((event) => (
            <Marker
              key={event.id}
              coordinate={{
                latitude: Number(event.latitude),
                longitude: Number(event.longitude),
              }}
              title={event.title}
              description={event.location}
              onPress={() => setSelectedEvent(event)}
            >
              <View
                style={[
                  styles.marker,
                  selectedEvent?.id === event.id &&
                  styles.markerSelected,
                ]}
              >
                <FontAwesome6
                  name="calendar-days"
                  size={17}
                  color={COLORS.text}
                  iconStyle="solid"
                />
              </View>
            </Marker>
          ))}
        </MapView>

        {/* Tombol lokasi pengguna */}
        <TouchableOpacity
          style={styles.locationButton}
          onPress={handleMyLocation}
          disabled={locationLoading}
        >
          {locationLoading ? (
            <ActivityIndicator color={COLORS.text} />
          ) : (
            <FontAwesome6
              name="location-crosshairs"
              size={21}
              color={COLORS.text}
            />
          )}
        </TouchableOpacity>

        {/* Jumlah event */}
        <View style={styles.eventCount}>
          <FontAwesome6
            name="calendar-check"
            size={13}
            color={COLORS.text}
          />
          <Text style={styles.eventCountText}>
            {events.length} Event
          </Text>
        </View>
      </View>

      {/* Panel informasi */}
      <View style={styles.bottomPanel}>
        {selectedEvent ? (
          <>
            <View style={styles.panelHeader}>
              <Text style={styles.panelTitle}>
                Event Dipilih
              </Text>

              <TouchableOpacity
                onPress={() => setSelectedEvent(null)}
              >
                <FontAwesome6
                  name="xmark"
                  size={19}
                  color={COLORS.secondary}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.selectedCard}>
              <View style={styles.eventIcon}>
                <FontAwesome6
                  name="calendar-days"
                  size={25}
                  color="#D6A900"
                />
              </View>

              <View style={styles.eventInfo}>
                <Text style={styles.eventCategory}>
                  {selectedEvent.category || 'Umum'}
                </Text>

                <Text style={styles.eventTitle} numberOfLines={1}>
                  {selectedEvent.title}
                </Text>

                <Text style={styles.eventDetail} numberOfLines={1}>
                  <FontAwesome6
                    name="location-dot"
                    size={11}
                    color={COLORS.secondary}
                  />
                  {' '}{selectedEvent.location}
                </Text>

                <Text style={styles.eventDetail}>
                  <FontAwesome6
                    name="calendar"
                    size={11}
                    color={COLORS.secondary}
                  />
                  {' '}{formatDate(selectedEvent.date)}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.detailButton}
              onPress={() => openEventDetail(selectedEvent.id)}
            >
              <Text style={styles.detailButtonText}>
                Lihat Detail Event
              </Text>
              <FontAwesome6
                name="arrow-right"
                size={13}
                color={COLORS.text}
              />
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.panelTitle}>
              Jelajahi Event
            </Text>

            <Text style={styles.panelSubtitle}>
              Pilih salah satu marker pada peta untuk melihat informasi event.
            </Text>

            {loading ? (
              <ActivityIndicator
                color="#D6A900"
                style={{ marginTop: 18 }}
              />
            ) : events.length === 0 ? (
              <View style={styles.emptyState}>
                <FontAwesome6
                  name="map"
                  size={28}
                  color="#CCCCCC"
                />
                <Text style={styles.emptyText}>
                  Belum ada lokasi event yang tersedia.
                </Text>
              </View>
            ) : (
              <Text style={styles.availableText}>
                {events.length} lokasi event tersedia di peta.
              </Text>
            )}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.secondary,
    marginTop: 4,
  },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mapContainer: {
    flex: 1,
    marginHorizontal: 12,
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  marker: {
    width: 38,
    height: 38,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
  },
  markerSelected: {
    backgroundColor: '#FFB84D',
    transform: [{ scale: 1.15 }],
  },
  locationButton: {
    position: 'absolute',
    right: 14,
    bottom: 18,
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
  },
  eventCount: {
    position: 'absolute',
    top: 14,
    left: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: COLORS.white,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
    elevation: 3,
  },
  eventCountText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  bottomPanel: {
    backgroundColor: COLORS.white,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 18,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    minHeight: 165,
    marginTop: 12,
  },
  panelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  panelTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  panelSubtitle: {
    fontSize: 12,
    color: COLORS.secondary,
    lineHeight: 18,
    marginTop: 7,
  },
  selectedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 15,
    gap: 12,
  },
  eventIcon: {
    width: 58,
    height: 58,
    borderRadius: 13,
    backgroundColor: COLORS.softYellow,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eventInfo: {
    flex: 1,
    gap: 5,
  },
  eventCategory: {
    fontSize: 10,
    color: '#A87900',
    fontWeight: 'bold',
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  eventDetail: {
    fontSize: 11,
    color: COLORS.secondary,
  },
  detailButton: {
    height: 43,
    backgroundColor: COLORS.primary,
    borderRadius: 11,
    marginTop: 15,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 9,
  },
  detailButtonText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  emptyState: {
    alignItems: 'center',
    marginTop: 20,
    gap: 9,
  },
  emptyText: {
    fontSize: 12,
    color: COLORS.secondary,
    textAlign: 'center',
  },
  availableText: {
    fontSize: 11,
    color: '#A87900',
    marginTop: 15,
    fontWeight: '600',
  },
});
