
import React, { useEffect, useState } from 'react';
import {View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert,} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {FontAwesome6} from '@react-native-vector-icons/fontawesome6';
import { onValue, ref, remove } from 'firebase/database';

import { auth, db } from '@/services/firebase';
import { Event } from '@/types/event';

const COLORS = {
    primary: '#FFD84D',
    background: '#FFFDF5',
    orange: '#FFB84D',
    text: '#333333',
    border: '#E8E8E8',
    secondary: '#777777',
    input: '#F2F2F2',
    green: '#EAF4E5',
    red: '#FCE9E7',
};

export default function EventDetailScreen() {
    const router = useRouter();
    const { id } = useLocalSearchParams<{ id: string }>();

    const [event, setEvent] = useState<Event | null>(null);
    const [loading, setLoading] = useState(true);
    const [deleting, setDeleting] = useState(false);

    // Mengambil detail event berdasarkan ID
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
                    setEvent({
                        id,
                        ...snapshot.val(),
                    } as Event);
                } else {
                    setEvent(null);
                }

                setLoading(false);
            },
            (error) => {
                console.error('Gagal mengambil detail event:', error);
                setLoading(false);
                Alert.alert(
                    'Gagal Memuat Event',
                    'Terjadi kesalahan saat mengambil data event.'
                );
            }
        );

        return () => unsubscribe();
    }, [id]);

    // Memeriksa apakah event dimiliki oleh pengguna yang sedang login
    const isOwner =
        !!event &&
        !!auth.currentUser &&
        event.createdBy === auth.currentUser.uid;

    // Format tanggal
    const formatDate = (dateString: string) => {
        const [year, month, day] = dateString.split('-').map(Number);
        const date = new Date(year, month - 1, day);

        return date.toLocaleDateString('id-ID', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
        });
    };

    // Menghapus event
    const handleDeleteEvent = () => {
        if (!event || !isOwner || !id) return;

        Alert.alert(
            'Hapus Event',
            'Apakah kamu yakin ingin menghapus event ini? Data yang sudah dihapus tidak dapat dikembalikan.',
            [
                {
                    text: 'Batal',
                    style: 'cancel',
                },
                {
                    text: 'Hapus',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            setDeleting(true);

                            await remove(ref(db, `events/${id}`));

                            Alert.alert(
                                'Event Dihapus',
                                'Event berhasil dihapus.',
                                [
                                    {
                                        text: 'OK',
                                        onPress: () => router.replace('/(tabs)'),
                                    },
                                ]
                            );
                        } catch (error) {
                            console.error('Gagal menghapus event:', error);
                            setDeleting(false);

                            Alert.alert(
                                'Gagal Menghapus',
                                'Terjadi kesalahan saat menghapus event. Silakan coba kembali.'
                            );
                        }
                    },
                },
            ]
        );
    };

    // Tampilan loading
    if (loading) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color={COLORS.orange} />
                <Text style={styles.loadingText}>Memuat detail event...</Text>
            </View>
        );
    }

    // Tampilan jika event tidak ditemukan
    if (!event) {
        return (
            <View style={styles.centerContainer}>
                <View style={styles.emptyIcon}>
                    <FontAwesome6
                        name="calendar-xmark"
                        size={35}
                        color={COLORS.secondary}
                        iconStyle="regular"
                    />
                </View>

                <Text style={styles.emptyTitle}>Event Tidak Ditemukan</Text>
                <Text style={styles.emptyDescription}>
                    Event mungkin sudah dihapus atau tidak tersedia.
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

    return (
        <View style={styles.container}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {/* Header */}
                <View style={styles.header}>
                    <TouchableOpacity
                        style={styles.backIcon}
                        onPress={() =>  router.replace('/(tabs)')}
                    >
                        <FontAwesome6
                            name="arrow-left"
                            size={18}
                            color={COLORS.text}
                            iconStyle="solid"
                        />
                    </TouchableOpacity>

                    <Text style={styles.headerTitle}>Detail Event</Text>

                    <View style={styles.headerSpacer} />
                </View>

                {/* Banner Event */}
                <View style={styles.banner}>
                    <View style={styles.bannerIcon}>
                        <FontAwesome6
                            name="calendar-days"
                            size={48}
                            color={COLORS.text}
                            iconStyle="solid"
                        />
                    </View>

                    <View style={styles.categoryBadge}>
                        <Text style={styles.categoryText}>{event.category}</Text>
                    </View>
                </View>

                {/* Judul dan Deskripsi */}
                <View style={styles.titleSection}>
                    <Text style={styles.eventTitle}>{event.title}</Text>
                    <Text style={styles.eventDescription}>
                        {event.description}
                    </Text>
                </View>

                {/* Informasi Event */}
                <View style={styles.infoCard}>
                    <Text style={styles.sectionTitle}>Informasi Event</Text>

                    <View style={styles.infoRow}>
                        <View style={styles.infoIcon}>
                            <FontAwesome6
                                name="calendar"
                                size={18}
                                color={COLORS.text}
                                iconStyle="regular"
                            />
                        </View>

                        <View style={styles.infoContent}>
                            <Text style={styles.infoLabel}>Tanggal</Text>
                            <Text style={styles.infoValue}>
                                {formatDate(event.date)}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.infoRow}>
                        <View style={styles.infoIcon}>
                            <FontAwesome6
                                name="clock"
                                size={18}
                                color={COLORS.text}
                                iconStyle="regular"
                            />
                        </View>

                        <View style={styles.infoContent}>
                            <Text style={styles.infoLabel}>Waktu</Text>
                            <Text style={styles.infoValue}>{event.time} WIB</Text>
                        </View>
                    </View>

                    <View style={styles.infoRow}>
                        <View style={styles.infoIcon}>
                            <FontAwesome6
                                name="location-dot"
                                size={18}
                                color={COLORS.text}
                                iconStyle="solid"
                            />
                        </View>

                        <View style={styles.infoContent}>
                            <Text style={styles.infoLabel}>Lokasi</Text>
                            <Text style={styles.infoValue}>{event.location}</Text>
                        </View>
                    </View>

                    <View style={styles.infoRow}>
                        <View style={styles.infoIcon}>
                            <FontAwesome6
                                name="users"
                                size={18}
                                color={COLORS.text}
                                iconStyle="solid"
                            />
                        </View>

                        <View style={styles.infoContent}>
                            <Text style={styles.infoLabel}>Kapasitas Peserta</Text>
                            <Text style={styles.infoValue}>
                                Maksimal {event.capacity} orang
                            </Text>
                        </View>
                    </View>
                </View>

                {/* Koordinat Lokasi */}
                <View style={styles.coordinateCard}>
                    <View style={styles.coordinateHeader}>
                        <FontAwesome6
                            name="map-location-dot"
                            size={19}
                            color={COLORS.text}
                            iconStyle="solid"
                        />
                        <Text style={styles.sectionTitle}>Koordinat Lokasi</Text>
                    </View>

                    <View style={styles.coordinateItem}>
                        <Text style={styles.coordinateLabel}>Latitude</Text>
                        <Text style={styles.coordinateValue}>
                            {Number(event.latitude).toFixed(6)}
                        </Text>
                    </View>

                    <View style={styles.coordinateItem}>
                        <Text style={styles.coordinateLabel}>Longitude</Text>
                        <Text style={styles.coordinateValue}>
                            {Number(event.longitude).toFixed(6)}
                        </Text>
                    </View>

                    <TouchableOpacity
                        style={styles.mapButton}
                        onPress={() => router.push('/explore')}
                    >
                        <FontAwesome6
                            name="map"
                            size={15}
                            color={COLORS.text}
                            iconStyle="solid"
                        />
                        <Text style={styles.mapButtonText}>Lihat di Explore</Text>
                    </TouchableOpacity>
                </View>

                {/* Informasi Pembuat */}
                <View style={styles.creatorCard}>
                    <FontAwesome6
                        name="circle-user"
                        size={22}
                        color={COLORS.secondary}
                        iconStyle="regular"
                    />

                    <View style={styles.creatorContent}>
                        <Text style={styles.creatorLabel}>Dibuat oleh</Text>
                        <Text style={styles.creatorValue}>
                            {isOwner
                                ? 'Kamu'
                                : 'Penyelenggara Event'}
                        </Text>
                    </View>
                </View>

                {/* Tombol Pengelolaan khusus pemilik */}
                {isOwner && (
                    <View style={styles.ownerSection}>
                        <Text style={styles.ownerTitle}>Kelola Event</Text>
                        <Text style={styles.ownerDescription}>
                            Kamu adalah penyelenggara event ini.
                        </Text>

                        <TouchableOpacity
                            style={styles.editButton}
                            onPress={() =>
                                router.push(`/event/edit/${id}`)
                            }
                            disabled={deleting}
                        >
                            <FontAwesome6
                                name="pen-to-square"
                                size={16}
                                color={COLORS.text}
                                iconStyle="solid"
                            />
                            <Text style={styles.editButtonText}>Edit Event</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.deleteButton}
                            onPress={handleDeleteEvent}
                            disabled={deleting}
                        >
                            {deleting ? (
                                <ActivityIndicator color="#C94C43" />
                            ) : (
                                <>
                                    <FontAwesome6
                                        name="trash"
                                        size={16}
                                        color="#C94C43"
                                        iconStyle="solid"
                                    />
                                    <Text style={styles.deleteButtonText}>
                                        Hapus Event
                                    </Text>
                                </>
                            )}
                        </TouchableOpacity>
                    </View>
                )}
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
    emptyIcon: {
        width: 80,
        height: 80,
        borderRadius: 25,
        backgroundColor: COLORS.input,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 18,
    },
    emptyTitle: {
        fontSize: 19,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    emptyDescription: {
        fontSize: 13,
        color: COLORS.secondary,
        textAlign: 'center',
        marginTop: 8,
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
        justifyContent: 'space-between',
        marginBottom: 22,
    },
    backIcon: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: COLORS.input,
        justifyContent: 'center',
        alignItems: 'center',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    headerSpacer: {
        width: 40,
    },
    banner: {
        height: 170,
        borderRadius: 18,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        marginBottom: 20,
    },
    bannerIcon: {
        width: 95,
        height: 95,
        borderRadius: 30,
        backgroundColor: '#FFE98D',
        alignItems: 'center',
        justifyContent: 'center',
    },
    categoryBadge: {
        position: 'absolute',
        bottom: 13,
        left: 13,
        backgroundColor: '#FFFFFF',
        borderRadius: 20,
        paddingHorizontal: 13,
        paddingVertical: 7,
    },
    categoryText: {
        fontSize: 11,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    titleSection: {
        marginBottom: 22,
    },
    eventTitle: {
        fontSize: 23,
        fontWeight: 'bold',
        color: COLORS.text,
        lineHeight: 30,
    },
    eventDescription: {
        fontSize: 13,
        color: COLORS.secondary,
        lineHeight: 21,
        marginTop: 10,
    },
    infoCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 17,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 20,
        gap: 13,
    },
    infoIcon: {
        width: 42,
        height: 42,
        borderRadius: 13,
        backgroundColor: '#FFF1BD',
        alignItems: 'center',
        justifyContent: 'center',
    },
    infoContent: {
        flex: 1,
    },
    infoLabel: {
        fontSize: 11,
        color: COLORS.secondary,
        marginBottom: 4,
    },
    infoValue: {
        fontSize: 13,
        fontWeight: '600',
        color: COLORS.text,
        lineHeight: 19,
    },
    coordinateCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 16,
        padding: 17,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    coordinateHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        marginBottom: 17,
    },
    coordinateItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    coordinateLabel: {
        fontSize: 12,
        color: COLORS.secondary,
    },
    coordinateValue: {
        fontSize: 12,
        fontWeight: '600',
        color: COLORS.text,
    },
    mapButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 9,
        backgroundColor: COLORS.primary,
        borderRadius: 11,
        paddingVertical: 12,
        marginTop: 7,
    },
    mapButtonText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    creatorCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: COLORS.input,
        borderRadius: 14,
        padding: 15,
        gap: 12,
        marginBottom: 22,
    },
    creatorContent: {
        flex: 1,
    },
    creatorLabel: {
        fontSize: 11,
        color: COLORS.secondary,
    },
    creatorValue: {
        fontSize: 13,
        fontWeight: 'bold',
        color: COLORS.text,
        marginTop: 3,
    },
    ownerSection: {
        marginBottom: 10,
    },
    ownerTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    ownerDescription: {
        fontSize: 12,
        color: COLORS.secondary,
        marginTop: 5,
        marginBottom: 15,
    },
    editButton: {
        backgroundColor: COLORS.primary,
        borderRadius: 12,
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 9,
        marginBottom: 10,
    },
    editButtonText: {
        fontSize: 13,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    deleteButton: {
        backgroundColor: COLORS.red,
        borderRadius: 12,
        minHeight: 48,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 9,
    },
    deleteButtonText: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#C94C43',
    },
});
