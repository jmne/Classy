import React, {useCallback, useEffect, useState} from 'react';
import {
    ActivityIndicator,
    FlatList,
    Modal,
    Pressable,
    RefreshControl,
    StyleSheet,
    TouchableOpacity,
    useColorScheme,
    useWindowDimensions
} from 'react-native';
import {Image} from 'expo-image';
import {Text, View} from '@/components/Themed';
import {SafeAreaView} from "react-native-safe-area-context";
import Animated, {useSharedValue} from 'react-native-reanimated';
import {Ionicons} from '@expo/vector-icons';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import {useAuth} from "@/context/AuthContext";
import {useUpload} from "@/context/UploadContext";
import {ALERT_TYPE, AlertNotificationRoot, Toast} from "react-native-alert-notification";
import {File, Paths} from "expo-file-system";
import {useRouter} from "expo-router";
import Colors from '@/constants/Colors';

const COLUMN_COUNT = 3;
const SPACING = 2;
const API_BASE_URL = "http://35.207.182.216";

interface BackendImage {
    id: string;
    user_uid: string;
    image_metadata: {
        userId: string;
        downloadURL: string;
        fileName: string;
        createdAt: string;
        location?: {
            latitude: number;
            longitude: number;
        };
        dimensions?: {
            width: number;
            height: number;
        };
        originalUri: string;
    };
    created_at: string;
}

export default function Index() {
    const {width, height} = useWindowDimensions();
    const colorScheme = useColorScheme();
    const {user} = useAuth();
    const {uploadQueue} = useUpload();
    const [images, setImages] = useState<BackendImage[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [isSelectionMode, setIsSelectionMode] = useState(false);
    const [selectedImageIds, setSelectedImageIds] = useState<Set<string>>(new Set());
    const router = useRouter();

    const itemSize = (width - (SPACING * (COLUMN_COUNT + 1))) / COLUMN_COUNT;

    // Animation values for zoom
    const scale = useSharedValue(1);
    const savedScale = useSharedValue(1);
    const translateX = useSharedValue(0);
    const translateY = useSharedValue(0);
    const savedTranslateX = useSharedValue(0);
    const savedTranslateY = useSharedValue(0);

    const toggleSelectionMode = useCallback(() => {
        if (isSelectionMode) {
            setIsSelectionMode(false);
            setSelectedImageIds(new Set());
        } else {
            setIsSelectionMode(true);
        }
    }, [isSelectionMode]);

    const toggleImageSelection = useCallback((id: string) => {
        setSelectedImageIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    }, []);

    const fetchImages = async (refreshing = false, background = false) => {
        if (!user) return;

        if (refreshing) setIsRefreshing(true);
        else if (!background) setIsLoading(true);

        try {
            const idToken = await user.getIdToken();
            setToken(idToken);

            const response = await fetch(`${API_BASE_URL}/images/`, {
                headers: {
                    'Authorization': `Bearer ${idToken}`,
                    'Accept': 'application/json',
                }
            });

            if (!response.ok) {
                throw new Error('Failed to fetch images');
            }

            const data = await response.json();
            setImages(data);
        } catch (error) {
            console.error('Error fetching images:', error);
            if (!background) {
                Toast.show({
                    type: ALERT_TYPE.DANGER,
                    title: "Error",
                    textBody: "Failed to load gallery images",
                });
            }
        } finally {
            setIsLoading(false);
            setIsRefreshing(false);
        }
    };

    useEffect(() => {
        fetchImages();

        // Set up regular polling every 30 seconds
        const intervalId = setInterval(() => {
            fetchImages(false, true);
        }, 3000);

        return () => clearInterval(intervalId);
    }, [user]);

    const onRefresh = useCallback(() => {
        fetchImages(true);
    }, [user]);

    const closeModal = useCallback(() => {
        setSelectedImage(null);
        scale.value = 1;
        savedScale.value = 1;
        translateX.value = 0;
        translateY.value = 0;
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
    }, []);

    const handleSave = async () => {
        if (!selectedImage) return;
        try {
            const {status} = await MediaLibrary.requestPermissionsAsync();
            if (status !== 'granted') {
                Toast.show({
                    type: ALERT_TYPE.INFO,
                    title: "Permission needed",
                    textBody: "Please grant gallery permissions to save the photo.",
                });
                return;
            }

            const path = await File.downloadFileAsync(selectedImage, Paths.cache, {
                headers: token ? {'Authorization': `Bearer ${token}`} : undefined,
                idempotent: true
            });
            await MediaLibrary.saveToLibraryAsync(path.uri);
            Toast.show({
                type: ALERT_TYPE.SUCCESS,
                title: "Success",
                textBody: "Image saved to gallery!",
            });
        } catch (error) {
            console.error(error);
            Toast.show({
                type: ALERT_TYPE.DANGER,
                title: "Error",
                textBody: "Failed to save image",
            });
        }
    };

    const handleShare = async () => {
        if (!selectedImage) return;
        try {
            if (!(await Sharing.isAvailableAsync())) {
                Toast.show({
                    type: ALERT_TYPE.DANGER,
                    title: "Error",
                    textBody: "Sharing is not available on this platform",
                });
                return;
            }

            const path = await File.downloadFileAsync(selectedImage, Paths.cache, {
                headers: token ? {'Authorization': `Bearer ${token}`} : undefined,
                idempotent: true
            });
            await Sharing.shareAsync(path.uri);
        } catch (error) {
            console.error(error);
            Toast.show({
                type: ALERT_TYPE.DANGER,
                title: "Error",
                textBody: "Failed to share image",
            });
        }
    };

    const deleteImage = async (imageId: string) => {
        const response = await fetch(`${API_BASE_URL}/images/${imageId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${token}`,
            }
        });

        if (!response.ok) {
            throw new Error(`Failed to delete image ${imageId}`);
        }
    };

    const handleDelete = async () => {
        if (!selectedImage) return;

        // Extract ID from the selectedImage URL
        const imageId = selectedImage.split('/').pop();
        if (!imageId) return;

        try {
            await deleteImage(imageId);

            // Remove from local state
            setImages(prev => prev.filter(img => img.id !== imageId));
            closeModal();

            Toast.show({
                type: ALERT_TYPE.SUCCESS,
                title: "Success",
                textBody: "Image deleted successfully",
            });
        } catch (error) {
            console.error(error);
            Toast.show({
                type: ALERT_TYPE.DANGER,
                title: "Error",
                textBody: "Failed to delete image",
            });
        }
    };

    const handleBulkDelete = async () => {
        if (selectedImageIds.size === 0) return;

        try {
            const idsToDelete = Array.from(selectedImageIds);

            // Execute all deletes in parallel
            await Promise.all(idsToDelete.map(id => deleteImage(id)));

            // Remove from local state
            setImages(prev => prev.filter(img => !selectedImageIds.has(img.id)));

            // Reset selection mode
            setIsSelectionMode(false);
            setSelectedImageIds(new Set());

            Toast.show({
                type: ALERT_TYPE.SUCCESS,
                title: "Success",
                textBody: `${idsToDelete.length} images deleted successfully`,
            });
        } catch (error) {
            console.error(error);
            Toast.show({
                type: ALERT_TYPE.DANGER,
                title: "Error",
                textBody: "Failed to delete some images",
            });
        }
    };

    const renderItem = ({item}: { item: any }) => {
        if (item.isUploading) {
            return (
                <View
                    style={[
                        styles.imageContainer,
                        {width: itemSize, height: itemSize, margin: SPACING / 2}
                    ]}
                >
                    <Image
                        source={{uri: item.uri || undefined}}
                        style={[styles.image, {opacity: 0.4}]}
                        contentFit="cover"
                    />
                    <View style={[StyleSheet.absoluteFill, {
                        justifyContent: 'center',
                        alignItems: 'center',
                        backgroundColor: 'rgba(0,0,0,0.2)'
                    }]}>
                        <ActivityIndicator size="small" color="#FF6B00"/>
                        <Text style={{
                            fontSize: 10,
                            color: '#FF6B00',
                            marginTop: 4,
                            fontWeight: 'bold'
                        }}>UPLOADING...</Text>
                    </View>
                </View>
            );
        }

        const isSelected = selectedImageIds.has(item.id);
        const imageUri = `${API_BASE_URL}/images/${item.id}`;

        return (
            <TouchableOpacity
                style={[
                    styles.imageContainer,
                    {width: itemSize, height: itemSize, margin: SPACING / 2}
                ]}
                activeOpacity={0.7}
                onPress={() => {
                    if (isSelectionMode) {
                        toggleImageSelection(item.id);
                    } else {
                        setSelectedImage(imageUri);
                    }
                }}
                onLongPress={() => {
                    if (!isSelectionMode) {
                        setIsSelectionMode(true);
                        toggleImageSelection(item.id);
                    }
                }}
            >
                <Image
                    source={{
                        uri: imageUri,
                        headers: token ? {'Authorization': `Bearer ${token}`} : undefined
                    }}
                    style={[styles.image, isSelected && {opacity: 0.7}]}
                    contentFit="cover"
                    transition={200}
                />
                {isSelected && (
                    <View style={{position: 'absolute', top: 5, right: 5, backgroundColor: 'transparent'}}>
                        <Ionicons name="checkmark-circle" size={24} color="#FF6B00"
                                  style={{backgroundColor: 'transparent'}}/>
                    </View>
                )}
            </TouchableOpacity>
        );
    };

    if (isLoading && !isRefreshing) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#FF6B00"/>
            </View>
        );
    }

    const uploadingItems = uploadQueue.map(item => ({
        ...item,
        isUploading: true,
        id: `uploading-${item.id}`
    }));

    return (
        <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
            {isSelectionMode ? (
                <View style={styles.header}>
                    <TouchableOpacity onPress={toggleSelectionMode}>
                        <Ionicons name="close" size={28} color="white"/>
                    </TouchableOpacity>
                    <Text style={{color: 'white', fontSize: 18, fontWeight: 'bold'}}>
                        {selectedImageIds.size} Selected
                    </Text>
                    <TouchableOpacity onPress={handleBulkDelete}>
                        <Ionicons name="trash-outline" size={28} color="#dc3545"/>
                    </TouchableOpacity>
                </View>
            ) : (
                <View style={styles.header}>
                    <View style={styles.logoContainer}>
                        <Image source={require('@/assets/images/icon.png')} style={styles.logo} contentFit="contain"/>
                        <Text style={styles.headerTitle}>Classy</Text>
                    </View>
                    <TouchableOpacity onPress={() => router.push('/profile')}>
                        {user?.photoURL ? (
                            <Image source={{uri: user.photoURL}} style={styles.avatar}/>
                        ) : (
                            <View style={styles.avatarPlaceholder}>
                                <Text style={styles.avatarInitial}>
                                    {user?.displayName?.[0] || user?.email?.[0]?.toUpperCase() || 'U'}
                                </Text>
                            </View>
                        )}
                    </TouchableOpacity>
                </View>
            )}

            <FlatList
                data={[...uploadingItems, ...images]}
                renderItem={renderItem}
                keyExtractor={(item) => item.id}
                extraData={{
                    selectedImageIds,
                    isSelectionMode,
                    uploadQueue // Also good to include this if uploading items change properties
                }}
                numColumns={COLUMN_COUNT}
                contentContainerStyle={[styles.gallery, {paddingBottom: 100}]}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl
                        refreshing={isRefreshing}
                        onRefresh={onRefresh}
                        tintColor="#FF6B00"
                    />
                }
                ListEmptyComponent={
                    <View style={styles.emptyContainer}>
                        <Text style={styles.emptyText}>No photos yet</Text>
                    </View>
                }
            />

            <Modal
                visible={!!selectedImage}
                transparent={true}
                animationType="fade"
                onRequestClose={closeModal}
            >
                <AlertNotificationRoot theme={colorScheme === 'dark' ? 'dark' : 'light'}>
                    <View style={styles.modalOverlay}>
                        <Animated.View style={[styles.fullImageContainer]}>
                            {selectedImage && (
                                <Image
                                    source={{
                                        uri: selectedImage,
                                        headers: token ? {'Authorization': `Bearer ${token}`} : undefined
                                    }}
                                    style={{width: width, height: height}}
                                    contentFit="contain"
                                />
                            )}
                        </Animated.View>

                        <View style={styles.topControls}>
                            <Pressable style={styles.controlButton} onPress={closeModal}>
                                <Ionicons name="close" size={28} color="white"/>
                            </Pressable>
                        </View>

                        <View style={styles.bottomControls}>
                            <TouchableOpacity style={styles.actionButton} onPress={handleSave}>
                                <Ionicons name="download-outline" size={24} color="white"/>
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.actionButton} onPress={handleShare}>
                                <Ionicons name="share-outline" size={24} color="white"/>
                            </TouchableOpacity>

                            <TouchableOpacity style={[styles.actionButton, {backgroundColor: 'rgba(220, 53, 69, 0.8)'}]}
                                              onPress={handleDelete}>
                                <Ionicons name="trash-outline" size={24} color="white"/>
                            </TouchableOpacity>
                        </View>
                    </View>
                </AlertNotificationRoot>
            </Modal>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#000',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 10,
        backgroundColor: '#000',
    },
    logoContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    logo: {
        width: 40,
        height: 40
    },
    headerTitle: {
        fontSize: 25,
        fontWeight: 'bold',
        color: 'white',
        letterSpacing: 0,
        marginLeft: 2,
    },
    avatar: {
        width: 36,
        height: 36,
        borderRadius: 18,
        borderWidth: 1.5,
        borderColor: Colors.accent.gold,
    },
    avatarPlaceholder: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: '#222',
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: 1.5,
        borderColor: Colors.accent.gold,
    },
    avatarInitial: {
        color: Colors.accent.gold,
        fontSize: 16,
        fontWeight: 'bold',
    },
    gallery: {
        padding: SPACING / 2,
    },
    imageContainer: {
        overflow: 'hidden',
        borderRadius: 8,
        backgroundColor: '#1a1a1a',
    },
    image: {
        flex: 1,
        width: '100%',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#000',
    },
    emptyContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        marginTop: 100,
        backgroundColor: 'transparent',
    },
    emptyText: {
        color: '#666',
        fontSize: 18,
        fontFamily: 'SpaceMono',
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.95)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    fullImageContainer: {
        width: '100%',
        height: '100%',
        justifyContent: 'center',
        alignItems: 'center',
    },
    topControls: {
        position: 'absolute',
        top: 60,
        left: 20,
        right: 20,
        flexDirection: 'row',
        justifyContent: 'flex-end',
        backgroundColor: 'transparent',
    },
    bottomControls: {
        position: 'absolute',
        bottom: 25,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        gap: 30,
        backgroundColor: 'transparent',
    },
    controlButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(35,35,35,0.8)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(35,35,35,0.8)',
        paddingVertical: 12,
        paddingHorizontal: 25,
        borderRadius: 25,
        gap: 10,
    },
    actionText: {
        color: 'white',
        fontSize: 16,
        fontWeight: '600',
    }
});
