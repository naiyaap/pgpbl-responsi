import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, View, SectionList, ActivityIndicator, RefreshControl, TouchableOpacity, Alert } from 'react-native';
import { initializeApp } from 'firebase/app';
import { getDatabase, ref, onValue, remove } from 'firebase/database';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import FontAwesome6 from '@react-native-vector-icons/fontawesome6';
import { useRouter } from 'expo-router';



const firebaseConfig = {
    apiKey: "AIzaSyDBclaHPXLJPR5IFFXwT1yztAV8rRLnWMA",
    authDomain: "pgpbl2026-31da2.firebaseapp.com",
    databaseURL: "https://pgpbl2026-31da2-default-rtdb.firebaseio.com",
    projectId: "pgpbl2026-31da2",
    storageBucket: "pgpbl2026-31da2.firebasestorage.app",
    messagingSenderId: "802700535225",
    appId: "1:802700535225:web:ff3c7f8842e5b54d990268"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

export default function LokasiScreen() {
    const [sections, setSections] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    // get route from useRouter
    const router = useRouter();



    useEffect(() => {
        const pointsRef = ref(db, 'points/');


        // Listen for data changes
        const unsubscribe = onValue(pointsRef, (snapshot) => {
            const data = snapshot.val();
            if (data) {
                // Transform the Firebase object into an array
                const pointsArray = Object.keys(data).map(key => ({
                    id: key,
                    ...data[key]
                }));


                // Format for SectionList
                const formattedData = [{
                    title: 'Lokasi Tersimpan',
                    data: pointsArray
                }];
                setSections(formattedData);
            } else {
                setSections([]);
            }
            setLoading(false);
        }, (error) => {
            console.error(error);
            setLoading(false);
        });


        // Cleanup listener on component unmount
        return () => unsubscribe();
    }, []);


    const onRefresh = useCallback(() => {
        setRefreshing(true);
        // Since Firebase provides real-time data, we can simulate a refresh
        // for UX purposes. A real data refetch isn't strictly necessary unless
        // you want to force a re-read from the server.
        setTimeout(() => {
            setRefreshing(false);
        }, 1000);
    }, []);


    if (loading) {
        return (
            <ThemedView style={styles.container}>
                <ActivityIndicator size="large" />
            </ThemedView>
        );
    }

    // Delete
    const handleDelete = (id) => {
        Alert.alert(
            "Hapus Lokasi",
            "Apakah Anda yakin ingin menghapus lokasi ini?",
            [
                {
                    text: "Batal",
                    style: "cancel"
                },
                {
                    text: "Hapus",
                    onPress: () => {
                        const pointRef = ref(db, `points/${id}`);
                        remove(pointRef);
                    },
                    style: "destructive"
                }
            ]
        );
    };

    // Navigate to form edit screen
    const handleEdit = (item) => {
        router.push({
            pathname: "/formeditlocation",
            params: {
                id: item.id,
                name: item.name,
                description: item.description,
                coordinates: item.coordinates,
                accuration: item.accuration || ''
            }
        });
    };


    return (
        <View style={styles.container}>
            {sections.length > 0 ? (
                <SectionList
                    sections={sections}
                    keyExtractor={(item) => item.id}
                    renderItem={({ item }) => (
                        <View style={styles.viewItem}>
                            <View style={styles.item}>
                                <ThemedText style={styles.itemName}>{item.name}</ThemedText>
                                <ThemedText style={styles.itemData}>{item.description}</ThemedText>
                                <ThemedText style={styles.itemData}>{item.coordinates}</ThemedText>
                            </View>
                            <View>
                                <TouchableOpacity onPress={() => handleDelete(item.id)} style={styles.deleteButton}>
                                    <FontAwesome6 name="trash" size={24} iconStyle="solid" color="#f00" />
                                </TouchableOpacity>
                            </View>
                            <View>
                                <TouchableOpacity onPress={() => handleEdit(item)} style={styles.viewButton}>
                                    <FontAwesome6 name="pencil" size={24} iconStyle="solid" color="#ffa500ff" />
                                </TouchableOpacity>
                            </View>
                        </View>
                    )}
                    renderSectionHeader={({ section: { title } }) => (
                        <ThemedText style={styles.header}>{title}</ThemedText>
                    )}
                    refreshControl={
                        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
                    }
                />
            ) : (
                <ThemedView style={styles.container}>
                    <ThemedText>Tidak ada data lokasi tersimpan.</ThemedText>
                </ThemedView>
            )}

        </View>
    );
}


const styles = StyleSheet.create({
    container: {
        flex: 1,
        marginTop: 30,
        paddingTop: 22,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff7ecff',
    },
    item: {
        backgroundColor: '#ffc7fbff',
        padding: 10,
        marginVertical: 5,
        marginHorizontal: 50,
        borderRadius: 8,
    },
    itemName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#000000ff',
    },
    itemData: {
        fontSize: 14,
        color: '#000000ff',
    },
    header: {
        fontSize: 24,
        fontWeight: 'bold',
        backgroundColor: '#676767ff',
        color: '#ffffffff',
        padding: 16,
    },

    deleteButton: {
        padding: 5,
        marginRight: 16,
    },
    viewItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },

    viewButton: {
        flexDirection: 'row',
        alignItems: 'center',
    }
});
