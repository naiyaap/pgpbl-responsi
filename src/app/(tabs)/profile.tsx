
import React, { useEffect, useState } from 'react';
import {View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert,} from 'react-native';
import { useRouter } from 'expo-router';
import {FontAwesome6} from '@react-native-vector-icons/fontawesome6';
import { onValue, ref } from 'firebase/database';
import { signOut } from 'firebase/auth';

import { auth, db } from '@/services/firebase';
import { Event } from '@/types/event';

const COLORS = {
    primary: '#FFD84D',
    background: '#FFFDF5',
    text: '#333333',
    secondary: '#777777',
    input: '#F2F2F2',
    border: '#E8E8E8',
    red: '#C94C43',
    softRed: '#FCE9E7',
    orange: '#FFB84D',
};

export default function ProfileScreen() {
    const router = useRouter();

    const user = auth.currentUser;

    const [myEvents, setMyEvents] = useState<Event[]>([]);
    const [loading, setLoading] = useState(true);

    // Mengambil event yang dibuat oleh pengguna
    useEffect(() => {
        if (!user) {
            setLoading(false);
            return;
        }

        const eventsRef = ref(db, 'events');

        const unsubscribe = onValue(
            eventsRef,
            (snapshot) => {
                const eventList: Event[] = [];

                snapshot.forEach((childSnapshot) => {
                    const data = childSnapshot.val();

                    if (data.createdBy === user.uid) {
                        eventList.push({
                            id: childSnapshot.key as string,
                            ...data,
                        } as Event);
                    }
                });

                eventList.sort((a, b) => b.createdAt - a.createdAt);

                setMyEvents(eventList);
                setLoading(false);
            },
            (error) => {
                console.error('Gagal mengambil event pengguna:', error);
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, [user?.uid]);

    // Logout akun
    const handleLogout = () => {
        Alert.alert(
            'Keluar dari Akun',
            'Apakah kamu yakin ingin keluar dari Asyikin?',
            [
                {
                    text: 'Batal',
                    style: 'cancel',
                },
                {
                    text: 'Logout',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await signOut(auth);
                            router.replace('/(auth)/login');
                        } catch (error) {
                            console.error('Gagal logout:', error);

                            Alert.alert(
                                'Logout Gagal',
                                'Terjadi kesalahan saat keluar dari akun.'
                            );
                        }
                    },
                },
            ]
        );
    };

    // Mengarahkan pengguna ke detail event
    const handleEventPress = (eventId: string) => {
        router.push(`/event/${eventId}`);
    };

    if (!user) {
        return (
            <View style={styles.centerContainer}>
                <FontAwesome6
                    name="user-lock"
                    size={40}
                    color={COLORS.secondary}
                    iconStyle="solid"
                />

                <Text style={styles.emptyTitle}>Belum Login</Text>
                <Text style={styles.emptyDescription}>
                    Silakan login untuk melihat profil akun kamu.
                </Text>

                <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={() => router.replace('/(auth)/login')}
                >
                    <Text style={styles.primaryButtonText}>Login</Text>
                </TouchableOpacity>
            </View>
        );
    }

    const displayName = user.displayName || 'Pengguna Asyikin';
    const email = user.email || '-';

    return (
        <View style={styles.container}>
            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
            >
                {/* Header */}
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>Profil Saya</Text>
                    <Text style={styles.headerSubtitle}>
                        Kenali dan kelola akun Asyikin kamu.
                    </Text>
                </View>

                {/* Kartu Profil */}
                <View style={styles.profileCard}>
                    <View style={styles.avatar}>
                        <FontAwesome6
                            name="user"
                            size={38}
                            color={COLORS.text}
                            iconStyle="solid"
                        />
                    </View>

                    <Text style={styles.userName}>{displayName}</Text>
                    <Text style={styles.userEmail}>{email}</Text>

                    <View style={styles.memberBadge}>
                        <FontAwesome6
                            name="circle-check"
                            size={12}
                            color="#4D9B62"
                            iconStyle="solid"
                        />
                        <Text style={styles.memberBadgeText}>
                            Anggota Asyikin
                        </Text>
                    </View>
                </View>

                {/* Statistik Event */}
                <View style={styles.statCard}>
                    <View style={styles.statIcon}>
                        <FontAwesome6
                            name="calendar-check"
                            size={22}
                            color={COLORS.text}
                            iconStyle="solid"
                        />
                    </View>

                    <View style={styles.statContent}>
                        <Text style={styles.statLabel}>Event yang Dibuat</Text>

                        {loading ? (
                            <ActivityIndicator
                                size="small"
                                color={COLORS.orange}
                                style={styles.statLoading}
                            />
                        ) : (
                            <Text style={styles.statNumber}>
                                {myEvents.length} Event
                            </Text>
                        )}
                    </View>
                </View>

                {/* Event Milik Pengguna */}
                <View style={styles.eventSection}>
                    <View style={styles.sectionHeader}>
                        <Text style={styles.sectionTitle}>Event Saya</Text>
                        <Text style={styles.eventCount}>
                            {myEvents.length} Event
                        </Text>
                    </View>

                    {loading ? (
                        <View style={styles.loadingCard}>
                            <ActivityIndicator
                                size="small"
                                color={COLORS.orange}
                            />
                            <Text style={styles.loadingText}>
                                Memuat event...
                            </Text>
                        </View>
                    ) : myEvents.length > 0 ? (
                        myEvents.map((item) => (
                            <TouchableOpacity
                                key={item.id}
                                style={styles.eventCard}
                                onPress={() => handleEventPress(item.id)}
                            >
                                <View style={styles.eventIcon}>
                                    <FontAwesome6
                                        name="calendar-days"
                                        size={21}
                                        color={COLORS.text}
                                        iconStyle="solid"
                                    />
                                </View>

                                <View style={styles.eventContent}>
                                    <Text
                                        style={styles.eventTitle}
                                        numberOfLines={1}
                                    >
                                        {item.title}
                                    </Text>

                                    <Text style={styles.eventCategory}>
                                        {item.category}
                                    </Text>

                                    <Text
                                        style={styles.eventLocation}
                                        numberOfLines={1}
                                    >
                                        <FontAwesome6
                                            name="location-dot"
                                            size={10}
                                            color={COLORS.secondary}
                                            iconStyle="solid"
                                        />{' '}
                                        {item.location}
                                    </Text>
                                </View>

                                <FontAwesome6
                                    name="chevron-right"
                                    size={14}
                                    color={COLORS.secondary}
                                    iconStyle="solid"
                                />
                            </TouchableOpacity>
                        ))
                    ) : (
                        <View style={styles.emptyEventCard}>
                            <FontAwesome6
                                name="calendar-plus"
                                size={30}
                                color={COLORS.secondary}
                                iconStyle="regular"
                            />

                            <Text style={styles.emptyEventTitle}>
                                Belum Ada Event
                            </Text>

                            <Text style={styles.emptyEventDescription}>
                                Event yang kamu buat akan muncul di sini.
                            </Text>

                            <TouchableOpacity
                                style={styles.createButton}
                                onPress={() => router.push('/add-event')}
                            >
                                <Text style={styles.createButtonText}>
                                    Buat Event
                                </Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

                {/* Informasi Aplikasi */}
                <View style={styles.aboutSection}>
                    <Text style={styles.sectionTitle}>Tentang Aplikasi</Text>

                    <View style={styles.aboutCard}>
                        <View style={styles.aboutIcon}>
                            <FontAwesome6
                                name="calendar-days"
                                size={23}
                                color={COLORS.text}
                                iconStyle="solid"
                            />
                        </View>

                        <View style={styles.aboutContent}>
                            <Text style={styles.aboutName}>Asyikin</Text>
                            <Text style={styles.aboutTagline}>
                                Find. Join. Have Fun.
                            </Text>
                        </View>

                        <Text style={styles.versionText}>v1.0.0</Text>
                    </View>
                </View>

                {/* Tombol Logout */}
                <TouchableOpacity
                    style={styles.logoutButton}
                    onPress={handleLogout}
                >
                    <FontAwesome6
                        name="right-from-bracket"
                        size={17}
                        color={COLORS.red}
                        iconStyle="solid"
                    />

                    <Text style={styles.logoutButtonText}>
                        Logout
                    </Text>
                </TouchableOpacity>

                <Text style={styles.footerText}>
                    Terima kasih sudah menjadi bagian dari Asyikin!
                </Text>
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
    primaryButton: {
        backgroundColor: COLORS.primary,
        borderRadius: 12,
        paddingHorizontal: 30,
        paddingVertical: 13,
        marginTop: 22,
    },
    primaryButtonText: {
        fontSize: 13,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    header: {
        marginBottom: 23,
    },
    headerTitle: {
        fontSize: 25,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    headerSubtitle: {
        fontSize: 12,
        color: COLORS.secondary,
        marginTop: 5,
    },
    profileCard: {
        backgroundColor: COLORS.primary,
        borderRadius: 20,
        padding: 25,
        alignItems: 'center',
        marginBottom: 18,
    },
    avatar: {
        width: 85,
        height: 85,
        borderRadius: 30,
        backgroundColor: '#FFE98D',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 15,
    },
    userName: {
        fontSize: 20,
        fontWeight: 'bold',
        color: COLORS.text,
        textAlign: 'center',
    },
    userEmail: {
        fontSize: 12,
        color: '#555555',
        marginTop: 6,
    },
    memberBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 20,
        marginTop: 14,
    },
    memberBadgeText: {
        fontSize: 11,
        fontWeight: '600',
        color: COLORS.text,
    },
    statCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 15,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: 16,
        marginBottom: 27,
        gap: 13,
    },
    statIcon: {
        width: 48,
        height: 48,
        borderRadius: 14,
        backgroundColor: '#FFF1BD',
        alignItems: 'center',
        justifyContent: 'center',
    },
    statContent: {
        flex: 1,
    },
    statLabel: {
        fontSize: 12,
        color: COLORS.secondary,
    },
    statNumber: {
        fontSize: 19,
        fontWeight: 'bold',
        color: COLORS.text,
        marginTop: 4,
    },
    statLoading: {
        alignSelf: 'flex-start',
        marginTop: 6,
    },
    eventSection: {
        marginBottom: 27,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 14,
    },
    sectionTitle: {
        fontSize: 17,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    eventCount: {
        fontSize: 11,
        color: COLORS.secondary,
    },
    loadingCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
        padding: 25,
        alignItems: 'center',
        gap: 10,
    },
    loadingText: {
        fontSize: 12,
        color: COLORS.secondary,
    },
    eventCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: 13,
        marginBottom: 10,
        gap: 12,
    },
    eventIcon: {
        width: 46,
        height: 46,
        borderRadius: 13,
        backgroundColor: '#FFF1BD',
        alignItems: 'center',
        justifyContent: 'center',
    },
    eventContent: {
        flex: 1,
    },
    eventTitle: {
        fontSize: 13,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    eventCategory: {
        fontSize: 11,
        color: COLORS.secondary,
        marginTop: 4,
    },
    eventLocation: {
        fontSize: 10,
        color: COLORS.secondary,
        marginTop: 5,
    },
    emptyEventCard: {
        backgroundColor: '#FFFFFF',
        borderRadius: 15,
        padding: 25,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: COLORS.border,
    },
    emptyEventTitle: {
        fontSize: 14,
        fontWeight: 'bold',
        color: COLORS.text,
        marginTop: 12,
    },
    emptyEventDescription: {
        fontSize: 11,
        color: COLORS.secondary,
        textAlign: 'center',
        marginTop: 6,
    },
    createButton: {
        backgroundColor: COLORS.primary,
        borderRadius: 10,
        paddingHorizontal: 20,
        paddingVertical: 11,
        marginTop: 15,
    },
    createButtonText: {
        fontSize: 12,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    aboutSection: {
        marginBottom: 25,
    },
    aboutCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: COLORS.border,
        padding: 15,
        marginTop: 13,
        gap: 12,
    },
    aboutIcon: {
        width: 45,
        height: 45,
        borderRadius: 13,
        backgroundColor: COLORS.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },
    aboutContent: {
        flex: 1,
    },
    aboutName: {
        fontSize: 14,
        fontWeight: 'bold',
        color: COLORS.text,
    },
    aboutTagline: {
        fontSize: 11,
        color: COLORS.secondary,
        marginTop: 4,
    },
    versionText: {
        fontSize: 10,
        color: COLORS.secondary,
    },
    logoutButton: {
        minHeight: 50,
        backgroundColor: COLORS.softRed,
        borderRadius: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
    },
    logoutButtonText: {
        fontSize: 13,
        fontWeight: 'bold',
        color: COLORS.red,
    },
    footerText: {
        textAlign: 'center',
        fontSize: 11,
        color: COLORS.secondary,
        marginTop: 17,
    },
});
