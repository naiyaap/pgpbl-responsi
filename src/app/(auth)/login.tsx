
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
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/services/firebase';

export default function LoginScreen() {
    const router = useRouter();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLogin = async () => {
        if (!email.trim() || !password) {
            Alert.alert('Perhatian', 'Email dan password wajib diisi.');
            return;
        }

        try {
            setLoading(true);

            await signInWithEmailAndPassword(
                auth,
                email.trim(),
                password
            );

            router.replace('/(tabs)');
        } catch (error: any) {
            let message = 'Terjadi kesalahan. Silakan coba kembali.';

            if (
                error.code === 'auth/invalid-credential' ||
                error.code === 'auth/wrong-password' ||
                error.code === 'auth/user-not-found'
            ) {
                message = 'Email atau password yang dimasukkan salah.';
            } else if (error.code === 'auth/invalid-email') {
                message = 'Format email tidak valid.';
            } else if (error.code === 'auth/too-many-requests') {
                message = 'Terlalu banyak percobaan. Coba beberapa saat lagi.';
            }

            Alert.alert('Login Gagal', message);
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
                    <Text style={styles.title}>Selamat Datang!</Text>
                    <Text style={styles.subtitle}>
                        Masuk dan temukan berbagai keseruan di sekitarmu.
                    </Text>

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
                        placeholder="Masukkan password"
                        placeholderTextColor="#999999"
                        secureTextEntry
                        value={password}
                        onChangeText={setPassword}
                    />

                    <TouchableOpacity
                        style={styles.loginButton}
                        onPress={handleLogin}
                        disabled={loading}
                    >
                        {loading ? (
                            <ActivityIndicator color="#333333" />
                        ) : (
                            <Text style={styles.loginButtonText}>Masuk</Text>
                        )}
                    </TouchableOpacity>

                    <View style={styles.registerContainer}>
                        <Text style={styles.registerText}>
                            Belum punya akun?{' '}
                        </Text>

                        <Link href="/(auth)/register" asChild>
                            <TouchableOpacity>
                                <Text style={styles.registerLink}>Daftar sekarang</Text>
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
        paddingVertical: 40,
    },
    header: {
        alignItems: 'center',
        marginBottom: 45,
    },
    logo: {
        width: 75,
        height: 75,
        borderRadius: 24,
        backgroundColor: '#FFD84D',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 12,
    },
    logoText: {
        fontSize: 42,
        fontWeight: 'bold',
        color: '#333333',
    },
    appName: {
        fontSize: 30,
        fontWeight: 'bold',
        color: '#333333',
    },
    tagline: {
        fontSize: 14,
        color: '#888888',
        marginTop: 5,
    },
    formContainer: {
        backgroundColor: '#FFFFFF',
        padding: 22,
        borderRadius: 20,
        elevation: 2,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333333',
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 13,
        color: '#888888',
        lineHeight: 20,
        marginBottom: 25,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333333',
        marginBottom: 8,
    },
    input: {
        height: 50,
        backgroundColor: '#F7F7F7',
        borderRadius: 12,
        paddingHorizontal: 15,
        fontSize: 14,
        color: '#333333',
        marginBottom: 18,
        borderWidth: 1,
        borderColor: '#EEEEEE',
    },
    loginButton: {
        height: 50,
        backgroundColor: '#FFD84D',
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 8,
    },
    loginButtonText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333333',
    },
    registerContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 25,
        flexWrap: 'wrap',
    },
    registerText: {
        fontSize: 13,
        color: '#777777',
    },
    registerLink: {
        fontSize: 13,
        fontWeight: 'bold',
        color: '#D69B00',
    },
});
