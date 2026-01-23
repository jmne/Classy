import {DarkTheme, DefaultTheme, ThemeProvider} from '@react-navigation/native';
import {Stack, useRouter, useSegments} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import {useEffect} from 'react';
import {ActivityIndicator, AppState, View} from 'react-native';
import 'react-native-reanimated';

import {useColorScheme} from '@/components/useColorScheme';
import {AuthProvider, useAuth} from '@/context/AuthContext';
import {UploadProvider} from '@/context/UploadContext';
import {SafeAreaProvider} from "react-native-safe-area-context";
import {StatusBar} from "expo-status-bar";
import {startLocationTracking} from "@/services/locationService";
import {AlertNotificationRoot} from "react-native-alert-notification";

export {
    // Catch any errors thrown by the Layout component.
    ErrorBoundary,
} from 'expo-router';

SplashScreen.setOptions({fade: true, duration: 500});

export default function RootLayout() {
    return (
        <AuthProvider>
            <UploadProvider>
                <RootLayoutNav/>
            </UploadProvider>
        </AuthProvider>
    );
}

function RootLayoutNav() {
    const colorScheme = useColorScheme();
    const {user, loading} = useAuth();
    const segments = useSegments();
    const router = useRouter();

    useEffect(() => {
        if (loading) return;

        const inAuthGroup = (segments[0]) === 'auth';

        if (!user && !inAuthGroup) {
            router.replace('/auth/login');
        } else if (user && inAuthGroup) {
            router.replace('/(tabs)');
        }

        if (user && AppState.currentState === 'active') {
            startLocationTracking().catch(err => console.error("Failed to start location tracking:", err));
        }
    }, [user, loading, segments]);

    if (loading) {
        return (
            <View style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
                <ActivityIndicator size="large"/>
            </View>
        );
    }

    return (
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
            <StatusBar style={"light"}/>
            <SafeAreaProvider>
                <AlertNotificationRoot theme={colorScheme === 'dark' ? 'dark' : 'light'}>
                    <Stack>
                        <Stack.Screen name="auth" options={{headerShown: false}}/>
                        <Stack.Protected guard={!!user}>
                            <Stack.Screen name="(tabs)" options={{headerShown: false}}/>
                            <Stack.Screen name="profile" options={{headerShown: false, presentation: 'modal'}}/>
                            <Stack.Screen name="classy" options={{headerShown: false}}/>
                        </Stack.Protected>
                    </Stack>
                </AlertNotificationRoot>
            </SafeAreaProvider>
        </ThemeProvider>
    );
}
