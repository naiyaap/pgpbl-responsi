
import React, { useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    StyleSheet,
    Alert,
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
} from 'react-native';
import { Link, useRouter } from 'expo-router';
import {
    createUserWithEmailAndPassword,
    updateProfile,
} from 'firebase/auth';
import { auth, db } from '@/services/firebase';
import { ref, set } from 'firebase/database';

export default function RegisterScreen() {
    const router = useRouter();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleRegister = async () => {
        if (!name.trim() || !email.trim() || !password || !confirmPassword) {
            Alert.alert('Perhatian', 'Semua kolom wajib diisi.');
            return;
        }

        if (password.length < 6) {
            Alert.alert('Perhatian', 'Password minimal 6 karakter.');
            return;
        }

        if (password !== confirmPassword) {
            Alert.alert('Perhatian', 'Konfirmasi password tidak sesuai.');
            return;
        }

        try {
            setLoading(true);

            const userCredential = await createUserWithEmailAndPassword(
                auth,
                email.trim(),
                password
            );

            const user = userCredential.user;

            await updateProfile(user, {
                displayName: name.trim(),
            });

            await set(ref(db, `users/${user.uid}`), {
                uid: user.uid,
                name: name.trim(),
                email: email.trim(),
                createdAt: Date.now(),
            });

            Alert.alert(
                'Registrasi Berhasil',
                'Akun Asyikin berhasil dibuat!',
                [
                    {
                        text: 'Mulai',
                        onPress: () => router.replace('/(tabs)'),
                    },
                ]
            );
        } catch (error: any) {
            let message = 'Terjadi kesalahan. Silakan coba kembali.';

            if (error.code === 'auth/email-already-in-use') {
                message = 'Email sudah digunakan oleh akun lain.';
            } else if (error.code === 'auth/invalid-email') {
                message = 'Format email tidak valid.';
            } else if (error.code === 'auth/weak-password') {
                message = 'Password terlalu lemah.';
            }

            Alert.alert('Registrasi Gagal', message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.header}>
                    <View style={styles.logo}>
                        <Text style={styles.logoText}>A</Text>
                    </View>

                    <Text style={styles.appName}>Asyikin</Text>
                    <Text style={styles.tagline}>
                        Find. Join. Have Fun.
                    </Text>
                </View>

                <View style={styles.formContainer}>
                    <Text style={styles.title}>Buat Akun Baru</Text>
                    <Text style={styles.subtitle}>
                        Bergabunglah dan temukan pengalaman seru bersama komunitas.
                    </Text>

                    <Text style={styles.label}>Nama Lengkap</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Masukkan nama lengkap"
                        placeholderTextColor="#999999"
                        value={name}
                        onChangeText={setName}
                    />

                    <Text style={styles.label}>Email</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Masukkan email"
                        placeholderTextColor="#999999"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        value={email}
                        onChangeText={setEmail}
                    />

                    <Text style={styles.label}>Password</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Minimal 6 karakter"
                        placeholderTextColor="#999999"
                        secureTextEntry
                        value={password}
                        onChangeText={setPassword}
                    />

                    <Text style={styles.label}>Konfirmasi Password</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="Ulangi password"
                        placeholderTextColor="#999999"
                        secureTextEntry
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                    />

                    <TouchableOpacity
                        style={styles.registerButton}
                        onPress={handleRegister}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#333333" />
                        ) : (
                            <Text style={styles.registerButtonText}>
                                Daftar
                            </Text>
                        )}
                    </TouchableOpacity>

                    <View style={styles.loginContainer}>
                        <Text style={styles.loginText}>
                            Sudah punya akun?{' '}
                        </Text>

                        <Link href="/(auth)/login" asChild>
                            <TouchableOpacity>
                                <Text style={styles.loginLink}>Masuk</Text>
                            </TouchableOpacity>
                        </Link>
                    </View>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFDF5',
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        paddingHorizontal: 25,
        paddingVertical: 35,
    },
    header: {
        alignItems: 'center',
        marginBottom: 30,
    },
    logo: {
        width: 65,
        height: 65,
        borderRadius: 22,
        backgroundColor: '#FFD84D',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 10,
    },
    logoText: {
        fontSize: 36,
        fontWeight: 'bold',
        color: '#333333',
    },
    appName: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#333333',
    },
    tagline: {
        fontSize: 13,
        color: '#888888',
        marginTop: 4,
    },
    formContainer: {
        backgroundColor: '#FFFFFF',
        padding: 22,
        borderRadius: 20,
        elevation: 2,
    },
    title: {
        fontSize: 23,
        fontWeight: 'bold',
        color: '#333333',
        marginBottom: 7,
    },
    subtitle: {
        fontSize: 13,
        color: '#888888',
        lineHeight: 19,
        marginBottom: 20,
    },
    label: {
        fontSize: 13,
        fontWeight: '600',
        color: '#333333',
        marginBottom: 7,
    },
    input: {
        height: 48,
        backgroundColor: '#F7F7F7',
        borderRadius: 12,
        paddingHorizontal: 14,
        fontSize: 13,
        color: '#333333',
        marginBottom: 15,
        borderWidth: 1,
        borderColor: '#EEEEEE',
    },
    registerButton: {
        height: 50,
        backgroundColor: '#FFD84D',
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 8,
    },
    registerButtonText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333333',
    },
    loginContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 22,
        flexWrap: 'wrap',
    },
    loginText: {
        fontSize: 13,
        color: '#777777',
    },
    loginLink: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#D69B00',
    },
});
