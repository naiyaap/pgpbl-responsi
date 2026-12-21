
import React, { useEffect, useState } from 'react';
import {View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, FlatList,} from 'react-native';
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
  input: '#F2F2F2',
  border: '#EEEEEE',
};

const CATEGORIES = [
  'Semua',
  'Olahraga',
  'Musik',
  'Kuliner',
  'Komunitas',
  'Edukasi',
  'Lainnya',
];

export default function HomeScreen() {
  const router = useRouter();

  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [search, setSearch] = useState('');

  const userName = auth.currentUser?.displayName || 'Teman';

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

          eventList.sort((a, b) => {
            return (a.date || '').localeCompare(b.date || '');
          });

          setEvents(eventList);
        } else {
          setEvents([]);
        }

        setLoading(false);
      },
      (error) => {
        console.log('Gagal mengambil data event:', error);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Filter event berdasarkan kategori dan pencarian
  const filteredEvents = events.filter((event) => {
    const matchCategory =
      selectedCategory === 'Semua' ||
      event.category?.toLowerCase() === selectedCategory.toLowerCase();

    const keyword = search.toLowerCase();

    const matchSearch =
      event.title?.toLowerCase().includes(keyword) ||
      event.location?.toLowerCase().includes(keyword);

    return matchCategory && matchSearch;
  });

  // Membuka halaman detail event
  const openEventDetail = (id: string) => {
    router.push(`/event/${id}`);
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

  // Kartu event
  const renderEventCard = (item: Event) => (
    <TouchableOpacity
      key={item.id}
      style={styles.eventCard}
      onPress={() => openEventDetail(item.id)}
      activeOpacity={0.8}
    >
      <View style={styles.eventImage}>
        <FontAwesome6
          name="calendar-days"
          size={32}
          color="#D6A900"
          iconStyle="solid"
        />
      </View>

      <View style={styles.eventInfo}>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryText}>
            {item.category || 'Umum'}
          </Text>
        </View>

        <Text style={styles.eventTitle} numberOfLines={2}>
          {item.title}
        </Text>

        <View style={styles.eventDetail}>
          <FontAwesome6
            name="calendar"
            size={13}
            color={COLORS.secondary}
          />
          <Text style={styles.detailText}>
            {formatDate(item.date)}
          </Text>
        </View>

        <View style={styles.eventDetail}>
          <FontAwesome6
            name="location-dot"
            size={13}
            color={COLORS.secondary}
          />
          <Text style={styles.detailText} numberOfLines={1}>
            {item.location}
          </Text>
        </View>
      </View>

      <FontAwesome6
        name="chevron-right"
        size={14}
        color="#AAAAAA"
      />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.appName}>Asyikin</Text>
            <Text style={styles.headerSubtitle}>
              Find. Join. Have Fun.
            </Text>
          </View>

          <TouchableOpacity style={styles.notificationButton}>
            <FontAwesome6
              name="bell"
              size={20}
              color={COLORS.text}
            />
          </TouchableOpacity>
        </View>

        {/* Sapaan */}
        <View style={styles.greeting}>
          <Text style={styles.greetingText}>
            Halo, {userName}! 👋
          </Text>
          <Text style={styles.greetingSubtitle}>
            Siap menemukan keseruan hari ini?
          </Text>
        </View>

        {/* Banner */}
        <View style={styles.banner}>
          <View style={styles.bannerContent}>
            <Text style={styles.bannerTitle}>
              Temukan Keseruan di Sekitarmu!
            </Text>

            <Text style={styles.bannerSubtitle}>
              Ikuti event menarik dan temukan teman baru bersama Asyikin.
            </Text>

            <TouchableOpacity
              style={styles.bannerButton}
              onPress={() => router.push('/explore')}
            >
              <Text style={styles.bannerButtonText}>
                Jelajahi Event
              </Text>
              <FontAwesome6
                name="arrow-right"
                size={12}
                color={COLORS.text}
              />
            </TouchableOpacity>
          </View>

          <FontAwesome6
            name="people-group"
            size={48}
            color="#D6A900"
            iconStyle="solid"
          />
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <FontAwesome6
            name="magnifying-glass"
            size={17}
            color={COLORS.secondary}
          />

          <TextInput
            style={styles.searchInput}
            placeholder="Cari event atau lokasi..."
            placeholderTextColor="#AAAAAA"
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {/* Kategori */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            Kategori Event
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryList}
          >
            {CATEGORIES.map((category) => (
              <TouchableOpacity
                key={category}
                style={[
                  styles.categoryButton,
                  selectedCategory === category &&
                  styles.categoryButtonActive,
                ]}
                onPress={() => setSelectedCategory(category)}
              >
                <Text
                  style={[
                    styles.categoryButtonText,
                    selectedCategory === category &&
                    styles.categoryButtonTextActive,
                  ]}
                >
                  {category}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Daftar Event */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              Event Menarik
            </Text>

            <TouchableOpacity
              onPress={() => router.push('/explore')}
            >
              <Text style={styles.seeAll}>Lihat Semua</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator
              size="large"
              color="#D6A900"
              style={styles.loader}
            />
          ) : filteredEvents.length > 0 ? (
            filteredEvents.map((item) => renderEventCard(item))
          ) : (
            <View style={styles.emptyContainer}>
              <FontAwesome6
                name="calendar-xmark"
                size={35}
                color="#CCCCCC"
              />

              <Text style={styles.emptyTitle}>
                Belum Ada Event
              </Text>

              <Text style={styles.emptySubtitle}>
                Event yang sesuai belum tersedia. Coba kategori atau pencarian lain.
              </Text>
            </View>
          )}
        </View>

        {/* Tambah Event */}
        <TouchableOpacity
          style={styles.addEventButton}
          onPress={() => router.push('/add-event')}
        >
          <FontAwesome6
            name="plus"
            size={16}
            color={COLORS.text}
          />
          <Text style={styles.addEventText}>
            Buat Event Baru
          </Text>
        </TouchableOpacity>

      </ScrollView>
    </View>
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
    paddingBottom: 25,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  appName: {
    fontSize: 25,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  headerSubtitle: {
    fontSize: 11,
    color: COLORS.secondary,
    marginTop: 2,
  },
  notificationButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  greeting: {
    marginTop: 28,
    marginBottom: 20,
  },
  greetingText: {
    fontSize: 21,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  greetingSubtitle: {
    fontSize: 13,
    color: COLORS.secondary,
    marginTop: 5,
  },
  banner: {
    backgroundColor: COLORS.softYellow,
    borderRadius: 18,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  bannerContent: {
    flex: 1,
    paddingRight: 8,
  },
  bannerTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: COLORS.text,
    lineHeight: 23,
  },
  bannerSubtitle: {
    fontSize: 11,
    color: '#666666',
    lineHeight: 17,
    marginTop: 7,
  },
  bannerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 10,
    marginTop: 12,
    gap: 8,
  },
  bannerButtonText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  searchContainer: {
    height: 48,
    backgroundColor: COLORS.white,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.text,
  },
  section: {
    marginTop: 25,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  categoryList: {
    gap: 9,
    paddingTop: 13,
  },
  categoryButton: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  categoryButtonText: {
    fontSize: 12,
    color: COLORS.secondary,
    fontWeight: '500',
  },
  categoryButtonTextActive: {
    color: COLORS.text,
    fontWeight: 'bold',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  seeAll: {
    fontSize: 12,
    fontWeight: '600',
    color: '#C18D00',
  },
  eventCard: {
    backgroundColor: COLORS.white,
    borderRadius: 15,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  eventImage: {
    width: 75,
    height: 85,
    borderRadius: 12,
    backgroundColor: COLORS.softYellow,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eventInfo: {
    flex: 1,
    gap: 5,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFF7DD',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  categoryText: {
    fontSize: 10,
    color: '#A87900',
    fontWeight: '600',
  },
  eventTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: COLORS.text,
  },
  eventDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontSize: 10,
    color: COLORS.secondary,
    flexShrink: 1,
  },
  loader: {
    marginVertical: 35,
  },
  emptyContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 15,
    padding: 25,
    alignItems: 'center',
    marginTop: 5,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: 'bold',
    color: COLORS.text,
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 11,
    color: COLORS.secondary,
    textAlign: 'center',
    lineHeight: 17,
    marginTop: 6,
  },
  addEventButton: {
    backgroundColor: COLORS.primary,
    height: 48,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 9,
    marginTop: 25,
  },
  addEventText: {
    fontSize: 13,
    fontWeight: 'bold',
    color: COLORS.text,
  },
});
