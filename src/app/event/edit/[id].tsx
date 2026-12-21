
import React, { useEffect, useState } from 'react';
import {View, Text, TextInput, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, KeyboardAvoidingView,Platform,} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {FontAwesome6} from '@react-native-vector-icons/fontawesome6';
import * as Location from 'expo-location';
import { onValue, ref, update } from 'firebase/database';

import { auth, db } from '@/services/firebase';
import { Event } from '@/types/event';

const COLORS = {
    primary: '#FFD84D',
    background: '#FFFDF5',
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

export default function EditEventScreen() {
    const router = useRouter();
    const { id } = useLocalSearchParams<{ id: string }>();

    const [event, setEvent] = useState<Event | null>(null);

    const [title, setTitle] = useState('');
    const [category, setCategory] = useState('');
    const [description, setDescription] = useState('');
    const [date, setDate] = useState('');
    const [time, setTime] = useState('');
    const [location, setLocation] = useState('');
    const [capacity, setCapacity] = useState('');
    const [latitude, setLatitude] = useState<number | null>(null);
    const [longitude, setLongitude] = useState<number | null>(null);

    const [loading, setLoading] = useState(true);
    const [loadingLocation, setLoadingLocation] = useState(false);
    const [saving, setSaving] = useState(false);

    // Mengambil data event yang akan diedit
    useEffect(() => {
        if (!id) {
            setLoading(false);
            return;
        }

        const eventRef = ref(db, `events/${id}`);

        const unsubscribe = onValue(
            eventRef,
            (snapshot) => {
                if (snapshot.exists()) {
                    const data = {
                        id,
                        ...snapshot.val(),
                    } as Event;

                    setEvent(data);

                    // Mengisi formulir dengan data sebelumnya
                    setTitle(data.title || '');
                    setCategory(data.category || '');
                    setDescription(data.description || '');
                    setDate(data.date || '');
                    setTime(data.time || '');
                    setLocation(data.location || '');
                    setCapacity(String(data.capacity || ''));
                    setLatitude(Number(data.latitude));
                    setLongitude(Number(data.longitude));
                } else {
                    setEvent(null);
                }

                setLoading(false);
            },
            (error) => {
                console.error('Gagal mengambil event:', error);
                setLoading(false);

                Alert.alert(
                    'Gagal Memuat Data',
                    'Terjadi kesalahan saat mengambil data event.'
                );
            }
        );

        return () => unsubscribe();
    }, [id]);

    // Mengambil koordinat lokasi terbaru
    const handleGetLocation = async () => {
        try {
            setLoadingLocation(true);

            const { status } =
                await Location.requestForegroundPermissionsAsync();

            if (status !== 'granted') {
                Alert.alert(
                    'Izin Lokasi Ditolak',
                    'Izinkan akses lokasi untuk memperbarui koordinat.'
                );
                return;
            }

            const currentLocation =
                await Location.getCurrentPositionAsync({
                    accuracy: Location.Accuracy.Balanced,
                });

            setLatitude(currentLocation.coords.latitude);
            setLongitude(currentLocation.coords.longitude);

            Alert.alert(
                'Lokasi Berhasil Diperbarui',
                'Koordinat terbaru berhasil diperoleh.'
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

    // Memvalidasi dan menyimpan perubahan event
    const handleUpdateEvent = async () => {
        if (!event || !id) return;

        if (!auth.currentUser) {
            Alert.alert(
                'Belum Login',
                'Silakan login terlebih dahulu.'
            );
            return;
        }

        if (event.createdBy !== auth.currentUser.uid) {
            Alert.alert(
                'Akses Ditolak',
                'Kamu tidak memiliki izin untuk mengubah event ini.'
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
            !capacity.trim()
        ) {
            Alert.alert(
                'Data Belum Lengkap',
                'Silakan lengkapi seluruh informasi event.'
            );
            return;
        }

        // Validasi tanggal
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

        // Validasi waktu
        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
            Alert.alert(
                'Format Waktu Tidak Valid',
                'Gunakan format 24 jam HH:mm, contohnya 08:30.'
            );
            return;
        }

        const eventCapacity = Number(capacity);

        if (
            !Number.isInteger(eventCapacity) ||
            eventCapacity <= 0
        ) {
            Alert.alert(
                'Kapasitas Tidak Valid',
                'Kapasitas harus berupa bilangan bulat lebih dari 0.'
            );
            return;
        }

        if (
            latitude === null ||
            longitude === null ||
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude)
        ) {
            Alert.alert(
                'Koordinat Tidak Valid',
                'Pastikan koordinat lokasi sudah tersedia.'
            );
            return;
        }

        try {
            setSaving(true);

            const updatedData = {
                title: title.trim(),
                category,
                description: description.trim(),
                date,
                time,
                location: location.trim(),
                latitude,
                longitude,
                capacity: eventCapacity,
            };

            await update(ref(db, `events/${id}`), updatedData);

            Alert.alert(
                'Event Berhasil Diperbarui!',
                'Perubahan informasi event berhasil disimpan.',
                [
                    {
                        text: 'Lihat Event',
                        onPress: () => router.replace(`/event/${id}`),
                    },
                ]
            );
        } catch (error) {
            console.error('Gagal memperbarui event:', error);

            Alert.alert(
                'Gagal Memperbarui Event',
                'Terjadi kesalahan saat menyimpan perubahan. Silakan coba kembali.'
            );
        } finally {
            setSaving(false);
        }
    };

    // Tampilan loading
    if (loading) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color={COLORS.primary} />
                <Text style={styles.loadingText}>Memuat data event...</Text>
            </View>
        );
    }

    // Event tidak ditemukan
    if (!event) {
        return (
            <View style={styles.centerContainer}>
                <FontAwesome6
                    name="calendar-xmark"
                    size={40}
                    color={COLORS.secondary}
                    iconStyle="regular"
                />

                <Text style={styles.emptyTitle}>Event Tidak Ditemukan</Text>
                <Text style={styles.emptyDescription}>
                    Data event tidak tersedia atau sudah dihapus.
                </Text>

                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => router.replace('/(tabs)')}
                >
                    <Text style={styles.backButtonText}>Kembali ke Beranda</Text>
                </TouchableOpacity>
            </View>
        );
    }

    // Memastikan hanya pemilik yang dapat mengakses halaman edit
    if (!auth.currentUser || event.createdBy !== auth.currentUser.uid) {
        return (
            <View style={styles.centerContainer}>
                <FontAwesome6
                    name="lock"
                    size={40}
                    color={COLORS.secondary}
                    iconStyle="solid"
                />

                <Text style={styles.emptyTitle}>Akses Ditolak</Text>
                <Text style={styles.emptyDescription}>
                    Hanya pembuat event yang dapat mengubah informasi acara ini.
                </Text>

                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => router.replace(`/event/${id}`)}
                >
                    <Text style={styles.backButtonText}>Kembali ke Detail</Text>
                </TouchableOpacity>
            </View>
        );
    }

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
                    <TouchableOpacity
                        style={styles.backIcon}
                        onPress={() => router.back()}
                    >
                        <FontAwesome6
                            name="arrow-left"
                            size={18}
                            color={COLORS.text}
                            iconStyle="solid"
                        />
                    </TouchableOpacity>

                    <View style={styles.headerTextContainer}>
                        <Text style={styles.headerTitle}>Edit Event</Text>
                        <Text style={styles.headerSubtitle}>
                            Perbarui informasi acara kamu
                        </Text>
                    </View>
                </View>

                {/* Informasi Event */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Informasi Event</Text>

                    <Text style={styles.label}>Nama Event *</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Nama event"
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
                        placeholder="Deskripsi event"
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
                            placeholder="YYYY-MM-DD"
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
                            placeholder="HH:mm"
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

                    <Text style={styles.label}>Koordinat Lokasi *</Text>

                    <TouchableOpacity
                        style={styles.locationButton}
                        onPress={handleGetLocation}
                        disabled={loadingLocation}
                    >
                        {loadingLocation ? (
                            <ActivityIndicator color={COLORS.text} />
                        ) : (
                            <FontAwesome6
                                name="location-crosshairs"
                                size={17}
                                color={COLORS.text}
                                iconStyle="solid"
                            />
                        )}

                        <Text style={styles.locationButtonText}>
                            {loadingLocation
                                ? 'Mengambil Lokasi...'
                                : 'Perbarui Koordinat Lokasi'}
                        </Text>
                    </TouchableOpacity>

                    {latitude !== null && longitude !== null && (
                        <View style={styles.coordinateBox}>
                            <FontAwesome6
                                name="circle-check"
                                size={15}
                                color="#4D9B62"
                                iconStyle="solid"
                            />

                            <View style={styles.coordinateTextContainer}>
                                <Text style={styles.coordinateTitle}>
                                    Koordinat lokasi
                                </Text>
                                <Text style={styles.coordinateText}>
                                    Latitude: {latitude.toFixed(6)}
                                </Text>
                                <Text style={styles.coordinateText}>
                                    Longitude: {longitude.toFixed(6)}
                                </Text>
                            </View>
                        </View>
                    )}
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
                            placeholder="Jumlah peserta"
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
                    onPress={handleUpdateEvent}
                    disabled={saving}
                >
                    {saving ? (
                        <ActivityIndicator color={COLORS.text} />
                    ) : (
                        <>
                            <FontAwesome6
                                name="floppy-disk"
                                size={16}
                                color={COLORS.text}
                                iconStyle="solid"
                            />
                            <Text style={styles.submitButtonText}>
                                Simpan Perubahan
                            </Text>
                        </>
                    )}
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={() => router.back()}
                    disabled={saving}
                >
                    <Text style={styles.cancelButtonText}>Batal</Text>
                </TouchableOpacity>

                <Text style={styles.footerText}>
                    Pastikan perubahan informasi event sudah benar.
                </Text>
            </ScrollView>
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
    centerContainer: {
        flex: 1,
        backgroundColor: COLORS.background,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 25,
    },
    loadingText: {
        fontSize: 13,
        color: COLORS.secondary,
        marginTop: 12,
    },
    emptyTitle: {
        fontSize: 19,
        fontWeight: 'bold',
        color: COLORS.text,
        marginTop: 15,
    },
    emptyDescription: {
        fontSize: 13,
        color: COLORS.secondary,
        textAlign: 'center',
        marginTop: 8,
        lineHeight: 20,
    },
    backButton: {
        backgroundColor: COLORS.primary,
        borderRadius: 12,
        paddingHorizontal: 22,
        paddingVertical: 13,
        marginTop: 22,
    },
    backButtonText: {
        fontSize: 13,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        marginBottom: 28,
    },
    backIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: COLORS.input,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTextContainer: {
        flex: 1,
    },
    headerTitle: {
        fontSize: 23,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    headerSubtitle: {
        fontSize: 12,
        color: COLORS.secondary,
        marginTop: 4,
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
    cancelButton: {
        minHeight: 48,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: COLORS.border,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 10,
    },
    cancelButtonText: {
        fontSize: 13,
        fontWeight: '600',
        color: COLORS.secondary,
    },
    footerText: {
        textAlign: 'center',
        fontSize: 11,
        color: COLORS.secondary,
        marginTop: 14,
    },
});
