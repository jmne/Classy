import React, {useEffect, useState} from 'react';
import {ActivityIndicator, RefreshControl, ScrollView, StyleSheet, TouchableOpacity} from 'react-native';
import {Image} from 'expo-image';
import {signOut} from 'firebase/auth';
import {auth} from '@/firebaseConfig';
import {useAuth} from '@/context/AuthContext';
import {Ionicons} from '@expo/vector-icons';

import {Text, useThemeColor, View} from '@/components/Themed';
import {SafeAreaView} from "react-native-safe-area-context";
import Colors from '@/constants/Colors';
import {useRouter} from "expo-router";

const API_BASE_URL = "http://35.207.182.216";

interface UserStats {
    total_images: number;
    total_locations: number;
    countries_visited: string[];
    cities_visited: string[];
    most_frequent_city: string;
    most_recent_city: string;
    average_images_per_city: number;
}

export default function Profile() {
    const {user} = useAuth();
    const iconColor = useThemeColor({}, 'text');
    const router = useRouter();
    const [stats, setStats] = useState<UserStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchStats = async () => {
        if (!user) return;
        try {
            const token = await user.getIdToken();
            const response = await fetch(`${API_BASE_URL}/stats`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                }
            });
            if (response.ok) {
                const data = await response.json();
                setStats(data);
            }
        } catch (error) {
            console.error("Failed to fetch stats", error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchStats();
    }, [user]);

    const onRefresh = () => {
        setRefreshing(true);
        fetchStats();
    };

    const handleSignOut = () => {
        signOut(auth).catch(error => console.error('Sign out error', error));
    };

    const ProfileItem = ({icon, label, value, onPress, showArrow = true}: any) => (
        <TouchableOpacity
            style={styles.itemContainer}
            onPress={onPress}
            activeOpacity={0.7}
        >
            <View style={styles.itemIconContainer}>
                <Ionicons name={icon} size={22} color={Colors.accent.gold}/>
            </View>
            <View style={styles.itemTextContainer}>
                <Text style={styles.itemLabel}>{label}</Text>
                {value && <Text style={styles.itemValue}>{value}</Text>}
            </View>
            {showArrow && <Ionicons name="chevron-forward" size={20} color={iconColor} style={{opacity: 0.3}}/>}
        </TouchableOpacity>
    );

    const StatCard = ({label, value, icon}: { label: string, value: string | number, icon: any }) => (
        <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
                <Ionicons name={icon} size={20} color={Colors.accent.gold}/>
            </View>
            <Text style={styles.statValue}>{value}</Text>
            <Text style={styles.statLabel}>{label}</Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.topHeader}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="chevron-back" size={28} color={iconColor}/>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Profile</Text>
                <View style={{width: 28}}/>
            </View>
            <ScrollView
                contentContainerStyle={styles.scrollContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh}
                                                tintColor={Colors.accent.gold}/>}
            >
                <View style={styles.header}>
                    <View style={styles.avatarContainer}>
                        {user?.photoURL ? (
                            <Image source={{uri: user.photoURL}} style={styles.avatar}/>
                        ) : (
                            <View style={styles.avatarPlaceholder}>
                                <Text
                                    style={styles.avatarInitial}>{user?.displayName?.[0] || user?.email?.[0]?.toUpperCase() || 'U'}</Text>
                            </View>
                        )}
                    </View>
                    <Text style={styles.name}>{user?.displayName || 'User'}</Text>
                    <Text style={styles.email}>{user?.email}</Text>
                </View>

                {loading ? (
                    <View style={styles.loadingContainer}>
                        <ActivityIndicator size="small" color={Colors.accent.gold}/>
                    </View>
                ) : stats ? (
                    <View style={styles.section}>
                        <Text style={styles.sectionTitle}>Your Journey</Text>

                        <View style={styles.statsGrid}>
                            <StatCard label="Photos" value={stats.total_images} icon="images-outline"/>
                            <StatCard label="Locations" value={stats.total_locations} icon="location-outline"/>
                            <StatCard label="Avg/City" value={stats.average_images_per_city} icon="analytics-outline"/>
                        </View>

                        <View style={styles.highlightsCard}>
                            <View style={styles.highlightRow}>
                                <View style={styles.highlightIcon}>
                                    <Ionicons name="globe-outline" size={20} color={Colors.accent.gold}/>
                                </View>
                                <View style={{backgroundColor: 'transparent', flex: 1}}>
                                    <Text style={styles.highlightLabel}>Countries Visited</Text>
                                    <View style={styles.tagsContainer}>
                                        {stats.countries_visited.map((country, index) => (
                                            <View key={index} style={styles.tag}>
                                                <Text style={styles.tagText}>{country}</Text>
                                            </View>
                                        ))}
                                    </View>
                                </View>
                            </View>

                            <View style={styles.separator}/>

                            <View style={styles.highlightRow}>
                                <View style={styles.highlightIcon}>
                                    <Ionicons name="business-outline" size={20} color={Colors.accent.gold}/>
                                </View>
                                <View style={{backgroundColor: 'transparent', flex: 1}}>
                                    <Text style={styles.highlightLabel}>Top City</Text>
                                    <Text style={styles.highlightValue}>{stats.most_frequent_city}</Text>
                                </View>
                            </View>

                            <View style={styles.separator}/>

                            <View style={styles.highlightRow}>
                                <View style={styles.highlightIcon}>
                                    <Ionicons name="time-outline" size={20} color={Colors.accent.gold}/>
                                </View>
                                <View style={{backgroundColor: 'transparent', flex: 1}}>
                                    <Text style={styles.highlightLabel}>Most Recent</Text>
                                    <Text style={styles.highlightValue}>{stats.most_recent_city}</Text>
                                </View>
                            </View>
                        </View>
                    </View>
                ) : null}

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Support</Text>
                    <View style={styles.card}>
                        <ProfileItem icon="information-circle-outline" label="About Classy"
                                     onPress={() => router.push("/classy")}/>
                    </View>
                </View>

                <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
                    <Ionicons name="log-out-outline" size={20} color="#FF3B30"/>
                    <Text style={styles.signOutText}>Sign Out</Text>
                </TouchableOpacity>

                <Text style={styles.versionText}>Version 1.0.0</Text>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    topHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 15,
        paddingVertical: 10,
    },
    backButton: {
        width: 40,
        height: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: 'bold',
    },
    scrollContent: {
        paddingBottom: 40,
    },
    header: {
        alignItems: 'center',
        paddingVertical: 30,
    },
    avatarContainer: {
        position: 'relative',
        marginBottom: 15,
    },
    avatar: {
        width: 110,
        height: 110,
        borderRadius: 55,
        borderWidth: 1,
        borderColor: Colors.accent.gold,
    },
    avatarPlaceholder: {
        width: 110,
        height: 110,
        borderRadius: 55,
        backgroundColor: '#f0f0f0',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 3,
        borderColor: Colors.accent.gold,
    },
    avatarInitial: {
        fontSize: 40,
        fontWeight: 'bold',
        color: Colors.accent.gold,
    },
    editAvatarButton: {
        position: 'absolute',
        right: 0,
        bottom: 0,
        backgroundColor: Colors.accent.gold,
        width: 34,
        height: 34,
        borderRadius: 17,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 3,
        borderColor: 'white',
    },
    name: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    email: {
        fontSize: 16,
        opacity: 0.6,
    },
    section: {
        paddingHorizontal: 20,
        marginTop: 25,
    },
    sectionTitle: {
        fontSize: 13,
        fontWeight: '600',
        textTransform: 'uppercase',
        opacity: 0.5,
        marginBottom: 10,
        marginLeft: 10,
    },
    card: {
        borderRadius: 16,
        overflow: 'hidden',
    },
    itemContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 15,
        paddingHorizontal: 15,
        backgroundColor: 'rgba(150, 150, 150, 0.05)',
    },
    itemIconContainer: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(207, 166, 91, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    itemTextContainer: {
        flex: 1,
        backgroundColor: 'transparent',
    },
    itemLabel: {
        fontSize: 16,
        fontWeight: '500',
    },
    itemValue: {
        fontSize: 14,
        opacity: 0.5,
        marginTop: 2,
    },
    itemSeparator: {
        height: 1,
        marginLeft: 60,
    },
    signOutButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 40,
        marginHorizontal: 20,
        paddingVertical: 15,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 59, 48, 0.05)',
        borderWidth: 1,
        borderColor: 'rgba(255, 59, 48, 0.2)',
    },
    signOutText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#FF3B30',
        marginLeft: 8,
    },
    versionText: {
        textAlign: 'center',
        fontSize: 12,
        opacity: 0.3,
        marginTop: 30,
    },
    // New Stats Styles
    loadingContainer: {
        padding: 20,
        alignItems: 'center',
    },
    statsGrid: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 15,
        gap: 10,
    },
    statCard: {
        flex: 1,
        backgroundColor: 'rgba(150, 150, 150, 0.05)',
        borderRadius: 16,
        padding: 15,
        alignItems: 'center',
    },
    statIconContainer: {
        marginBottom: 8,
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(207, 166, 91, 0.1)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    statValue: {
        fontSize: 20,
        fontWeight: 'bold',
        marginBottom: 2,
    },
    statLabel: {
        fontSize: 11,
        opacity: 0.6,
        textTransform: 'uppercase',
    },
    highlightsCard: {
        backgroundColor: 'rgba(150, 150, 150, 0.05)',
        borderRadius: 16,
        padding: 20,
    },
    highlightRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        backgroundColor: 'transparent',
    },
    highlightIcon: {
        marginRight: 10,
        marginTop: 5,
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: 'rgba(207, 166, 91, 0.1)',
        alignItems: 'center',
        justifyContent: 'center'
    },
    highlightLabel: {
        fontSize: 12,
        opacity: 0.5,
        textTransform: 'uppercase',
        marginBottom: 6,
        fontWeight: '600',
    },
    highlightValue: {
        fontSize: 16,
        fontWeight: '500',
    },
    tagsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        backgroundColor: 'transparent',
    },
    tag: {
        backgroundColor: 'rgba(207, 166, 91, 0.15)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 8,
    },
    tagText: {
        color: Colors.accent.gold,
        fontSize: 13,
        fontWeight: '500',
    },
    separator: {
        height: 1,
        backgroundColor: 'rgba(150, 150, 150, 0.1)',
        marginVertical: 15,
    }
});
