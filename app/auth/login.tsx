import React, {useEffect, useState} from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    TouchableOpacity
} from 'react-native';
import {Image} from 'expo-image';
import {Ionicons} from '@expo/vector-icons';
import {Text, TextInput, View} from '@/components/Themed';
import {Link} from 'expo-router';
import {GoogleAuthProvider, signInWithCredential, signInWithEmailAndPassword} from 'firebase/auth';
import {auth} from '@/firebaseConfig';
import {GoogleSignin, isErrorWithCode, statusCodes} from '@react-native-google-signin/google-signin';
import {GoogleAuth, GoogleAuthScopes} from 'react-native-google-auth';
import Colors from '@/constants/Colors';
import {SafeAreaView} from 'react-native-safe-area-context';
import {ALERT_TYPE, Toast} from "react-native-alert-notification";

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        GoogleAuth.configure({
            webClientId: "109942754631-1q68bhso8jt1708mue5avo9cmvv6nf5p.apps.googleusercontent.com",
            offlineAccess: true,
            scopes: [GoogleAuthScopes.PROFILE, GoogleAuthScopes.EMAIL],
        });
    }, []);

    const handleGoogleLogin = async () => {
        setLoading(true);
        try {
            await GoogleSignin.hasPlayServices();
            const response = await GoogleAuth.signIn();

            if (response.type === 'success') {
                const idToken = response.data.idToken;
                if (!idToken) {
                    throw new Error('No ID token found');
                }
                const credential = GoogleAuthProvider.credential(idToken);
                await signInWithCredential(auth, credential);
            }
        } catch (error: any) {
            console.log(error);
            if (isErrorWithCode(error)) {
                switch (error.code) {
                    case statusCodes.IN_PROGRESS:
                        break;
                    case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
                        Toast.show({
                            type: ALERT_TYPE.DANGER,
                            title: "Error",
                            textBody: "Google Play Services not available or outdated",
                        });
                        break;
                    default:
                        Toast.show({
                            type: ALERT_TYPE.DANGER,
                            title: "Google Sign-In Error",
                            textBody: error.message,
                        });
                }
            } else {
                Toast.show({
                    type: ALERT_TYPE.DANGER,
                    title: "Google Sign-In Error",
                    textBody: error.message,
                });
            }
        } finally {
            setLoading(false);
        }
    };

    const handleLogin = async () => {
        if (!email || !password) {
            Toast.show({
                type: ALERT_TYPE.DANGER,
                title: "Error",
                textBody: "Please enter both email and password",
            });
            return;
        }
        setLoading(true);
        try {
            await signInWithEmailAndPassword(auth, email, password);
        } catch (error: any) {
            Toast.show({
                type: ALERT_TYPE.DANGER,
                title: "Login Error",
                textBody: error.message,
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.container}
            >
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
                    <View style={styles.header}>
                        <Image
                            source={require('../../assets/images/icon.png')}
                            style={styles.logo}
                            contentFit="contain"
                        />
                        <Text style={styles.title}>Classy</Text>
                        <Text style={styles.subtitle}>Elegance in every snapshot</Text>
                    </View>

                    <View style={styles.form}>
                        <View style={styles.inputContainer}>
                            <Ionicons name="mail-outline" size={20} color={Colors.accent.gold}
                                      style={styles.inputIcon}/>
                            <TextInput
                                style={styles.input}
                                placeholder="Email"
                                value={email}
                                onChangeText={setEmail}
                                autoCapitalize="none"
                                keyboardType="email-address"
                                placeholderTextColor="#666"
                                darkColor="#1a1a1a"
                            />
                        </View>

                        <View style={styles.inputContainer}>
                            <Ionicons name="lock-closed-outline" size={20} color={Colors.accent.gold}
                                      style={styles.inputIcon}/>
                            <TextInput
                                style={styles.input}
                                placeholder="Password"
                                value={password}
                                onChangeText={setPassword}
                                secureTextEntry={!showPassword}
                                placeholderTextColor="#666"
                                darkColor="#1a1a1a"
                            />
                            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
                                <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20}
                                          color="#666"/>
                            </TouchableOpacity>
                        </View>

                        <TouchableOpacity style={styles.forgotPassword}>
                            <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.button, loading && styles.buttonDisabled]}
                            onPress={handleLogin}
                            disabled={loading}
                        >
                            {loading ? (
                                <ActivityIndicator color="#fff"/>
                            ) : (
                                <Text style={styles.buttonText}>Sign In</Text>
                            )}
                        </TouchableOpacity>

                        <View style={styles.dividerContainer}>
                            <View style={styles.divider}/>
                            <Text style={styles.orText}>OR</Text>
                            <View style={styles.divider}/>
                        </View>

                        <TouchableOpacity
                            style={styles.googleButton}
                            onPress={handleGoogleLogin}
                            disabled={loading}
                        >
                            <Ionicons name="logo-google" size={20} color="#fff" style={{marginRight: 10}}/>
                            <Text style={styles.googleButtonText}>Continue with Google</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.footer}>
                        <Text style={styles.footerText}>Don't have an account? </Text>
                        <Link href="/auth/signup" asChild>
                            <TouchableOpacity>
                                <Text style={styles.linkText}>Sign Up</Text>
                            </TouchableOpacity>
                        </Link>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#000',
    },
    container: {
        flex: 1,
    },
    scrollContent: {
        flexGrow: 1,
        paddingHorizontal: 30,
        paddingBottom: 30,
    },
    header: {
        alignItems: 'center',
        marginTop: 60,
        marginBottom: 40,
        backgroundColor: 'transparent',
    },
    logo: {
        width: 100,
        height: 100,
        marginBottom: 20,
    },
    title: {
        fontSize: 36,
        fontWeight: 'bold',
        color: Colors.accent.gold,
        letterSpacing: 2,
    },
    subtitle: {
        fontSize: 16,
        color: '#888',
        marginTop: 5,
    },
    form: {
        backgroundColor: 'transparent',
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1a1a1a',
        borderRadius: 12,
        marginBottom: 15,
        paddingHorizontal: 15,
        borderWidth: 1,
        borderColor: '#333',
    },
    inputIcon: {
        marginRight: 10,
    },
    input: {
        flex: 1,
        height: 55,
        fontSize: 16,
        color: '#fff',
    },
    eyeIcon: {
        padding: 5,
    },
    forgotPassword: {
        alignSelf: 'flex-end',
        marginBottom: 25,
        backgroundColor: 'transparent',
    },
    forgotPasswordText: {
        color: Colors.accent.gold,
        fontSize: 14,
        fontWeight: '500',
    },
    button: {
        backgroundColor: Colors.accent.gold,
        height: 55,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: Colors.accent.gold,
        shadowOffset: {width: 0, height: 4},
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 5,
    },
    buttonDisabled: {
        opacity: 0.7,
    },
    buttonText: {
        color: '#000',
        fontSize: 18,
        fontWeight: 'bold',
    },
    dividerContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        marginVertical: 30,
        backgroundColor: 'transparent',
    },
    divider: {
        flex: 1,
        height: 1,
        backgroundColor: '#333',
    },
    orText: {
        marginHorizontal: 15,
        color: '#666',
        fontSize: 14,
    },
    googleButton: {
        flexDirection: 'row',
        backgroundColor: '#1a1a1a',
        height: 55,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#333',
    },
    googleButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'center',
        marginTop: 'auto',
        paddingTop: 30,
        backgroundColor: 'transparent',
    },
    footerText: {
        color: '#888',
        fontSize: 15,
    },
    linkText: {
        color: Colors.accent.gold,
        fontSize: 15,
        fontWeight: 'bold',
    },
});
