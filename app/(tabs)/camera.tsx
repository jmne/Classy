import {ActivityIndicator, AppState, Image, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {useEffect, useRef, useState} from "react";
import {Camera, useCameraDevice, useCameraFormat, useCameraPermission} from "react-native-vision-camera";
import {Ionicons, MaterialCommunityIcons} from "@expo/vector-icons";
import {useRouter} from "expo-router";
import {SafeAreaView} from "react-native-safe-area-context";
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import {useAuth} from '@/context/AuthContext';
import {useUpload} from '@/context/UploadContext';
import {uploadUserImage} from '@/services/storageService';
import {ALERT_TYPE, Toast} from "react-native-alert-notification";
import {useIsFocused} from "@react-navigation/native";

export default function CameraScreen() {
    const [facing, setFacing] = useState<'back' | 'front'>('back');
    const [flash, setFlash] = useState<'on' | 'off'>('on');
    const {hasPermission, requestPermission} = useCameraPermission();
    const {isUploading, addUpload, removeUpload} = useUpload();
    const [capturedPhoto, setCapturedPhoto] = useState<{
        path: string,
        width: number,
        height: number,
        timestamp: Date
    } | null>(null);
    const cameraRef = useRef<Camera>(null);
    const router = useRouter();
    const {user} = useAuth();
    const device = useCameraDevice(facing);

    // Manage App State and Focus for Camera Active State
    const isFocused = useIsFocused();
    const [appState, setAppState] = useState(AppState.currentState);

    useEffect(() => {
        const subscription = AppState.addEventListener('change', nextAppState => {
            setAppState(nextAppState);
        });
        return () => subscription.remove();
    }, []);

    const format = useCameraFormat(device, [
        {photoResolution: {width: 1000, height: 1000}},
    ])

    const isActive = isFocused && appState === 'active';

    if (!hasPermission) {
        return (
            <View style={styles.container}>
                <View style={styles.permissionContainer}>
                    <Text style={styles.message}>WE NEED YOUR PERMISSION TO SHOW THE CAMERA</Text>
                    <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
                        <Text style={styles.permissionButtonText}>GRANT PERMISSION</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    if (!device) {
        return <View style={styles.container}><ActivityIndicator size="large" color="#FF6B00"/></View>;
    }

    function toggleCameraFacing() {
        setFacing(current => (current === 'back' ? 'front' : 'back'));
    }

    function toggleFlash() {
        if (!device?.hasFlash) return;
        setFlash(current => (current === 'off' ? 'on' : 'off'));
    }

    async function takePicture() {
        if (cameraRef.current && device) {
            try {
                if (!user) {
                    Toast.show({
                        type: ALERT_TYPE.DANGER,
                        title: "Error",
                        textBody: "You must be logged in to take photos.",
                    });
                    return;
                }

                // Only use flash if device supports it and it's enabled
                const flashMode = device.hasFlash ? flash : 'off';

                const photo = await cameraRef.current.takePhoto({
                    flash: flashMode,
                    enableShutterSound: true,
                });


                await Haptics.performAndroidHapticsAsync(
                    Haptics.AndroidHaptics.Confirm
                )

                if (photo) {
                    setCapturedPhoto({
                        path: photo.path,
                        width: photo.width,
                        height: photo.height,
                        timestamp: new Date()
                    });
                }
            } catch (error) {
                console.error("Error taking picture:", error);
                Toast.show({
                    type: ALERT_TYPE.DANGER,
                    title: "Error",
                    textBody: "Failed to take photo. Please try again.",
                });
            }
        }
    }

    async function confirmAndUpload() {
        if (!capturedPhoto || !user) return;

        // Capture local reference and clear capturedPhoto to let user continue
        const photoToUpload = capturedPhoto;
        const localUri = `file://${photoToUpload.path}`;
        setCapturedPhoto(null);

        const uploadId = addUpload(localUri);

        // Perform upload in the background
        await (async () => {
            try {
                // Get location if possible
                let locationData = undefined;
                try {
                    const {status} = await Location.requestForegroundPermissionsAsync();
                    if (status === 'granted') {
                        const location = await Location.getCurrentPositionAsync({});
                        locationData = {
                            latitude: location.coords.latitude,
                            longitude: location.coords.longitude,
                        };
                    }
                } catch (e) {
                    console.warn("Could not get location:", e);
                }

                console.log("Uploading photo:", photoToUpload.path);

                const idToken = await user.getIdToken();

                // Upload to Firebase
                await uploadUserImage(
                    photoToUpload.path,
                    user.uid,
                    idToken,
                    locationData,
                    {width: photoToUpload.width, height: photoToUpload.height}
                );

                Toast.show({
                    type: ALERT_TYPE.SUCCESS,
                    title: "Success",
                    textBody: "Photo uploaded successfully!",
                });
            } catch (error) {
                console.error("Error uploading picture:", error);
                Toast.show({
                    type: ALERT_TYPE.DANGER,
                    title: "Error",
                    textBody: "Failed to upload photo. Please try again.",
                });
            } finally {
                removeUpload(uploadId);
            }
        })();
    }

    function retakePicture() {
        setCapturedPhoto(null);
    }

    const closeCamera = () => {
        if (router.canGoBack()) {
            router.back();
        } else {
            router.replace('/(tabs)');
        }
    };

    const today = new Date();
    const dateString = (date: Date) => `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear().toString().slice(-2)}`;
    const timeString = (date: Date) => date.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    }).toUpperCase();

    if (capturedPhoto) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.container}>
                    <View style={styles.cameraWrapper}>
                        <Image
                            source={{uri: `file://${capturedPhoto.path}`}}
                            style={styles.camera}
                            resizeMode="cover"
                        />
                        <View style={styles.overlay}>
                            <View style={styles.dateStamp}>
                                <Text style={styles.dateText}>{dateString(capturedPhoto.timestamp)}</Text>
                                <Text style={styles.dateText}>{timeString(capturedPhoto.timestamp)}</Text>
                            </View>
                        </View>
                    </View>

                    <View style={styles.bottomBar}>
                        <TouchableOpacity
                            style={[styles.confirmButton, styles.retakeButton]}
                            onPress={retakePicture}
                        >
                            <Ionicons name="close" size={28} color="#FFF"/>
                            <Text style={styles.confirmButtonText}>RETAKE</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.confirmButton}
                            onPress={confirmAndUpload}
                        >
                            <Ionicons name="checkmark" size={28} color="#FFF"/>
                            <Text style={styles.confirmButtonText}>CONFIRM</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.container}>
                <View style={styles.cameraWrapper}>
                    <Camera
                        ref={cameraRef}
                        style={styles.camera}
                        device={device}
                        isActive={isActive}
                        photo={true}
                        outputOrientation={"device"}
                        format={format}
                        photoQualityBalance="speed"
                        exposure={-1}
                    />
                    <View style={styles.overlay}>
                        <View style={styles.dateStamp}>
                            <Text style={styles.dateText}>{dateString(today)}</Text>
                            <Text style={styles.dateText}>{timeString(today)}</Text>
                        </View>
                        <View style={styles.topOverlay}>
                            <View style={styles.recContainer}>
                                {isUploading ? (
                                    <ActivityIndicator size="small" color="#FF6B00" style={{marginRight: 6}}/>
                                ) : (
                                    <View style={styles.recDot}/>
                                )}
                                <Text style={styles.recText}>{isUploading ? 'UPLOADING...' : 'READY'}</Text>
                            </View>
                        </View>
                        <View style={styles.viewfinderCorners}/>
                    </View>
                </View>

                <View style={styles.topBar}>
                    <TouchableOpacity style={styles.iconButton} onPress={closeCamera}>
                        <Ionicons name="close" size={30} color="#FF6B00"/>
                    </TouchableOpacity>
                    {device.hasFlash && (
                        <TouchableOpacity style={styles.iconButton} onPress={toggleFlash}>
                            <MaterialCommunityIcons
                                name={flash === 'on' ? "flash" : "flash-off"}
                                size={30}
                                color={flash === 'on' ? "#FFD700" : "#FF6B00"}
                            />
                        </TouchableOpacity>
                    )}
                </View>

                <View style={styles.bottomBar}>
                    <TouchableOpacity style={styles.sideButton} onPress={() => router.push('/(tabs)')}>
                        <MaterialCommunityIcons name="image-multiple-outline" size={32} color="#444"/>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.shutterOuter} onPress={takePicture}>
                        <View style={styles.shutterInner}/>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.sideButton} onPress={toggleCameraFacing}>
                        <MaterialCommunityIcons name="camera-flip-outline" size={32} color="#444"/>
                    </TouchableOpacity>
                </View>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#1a1a1a', // Dark retro plastic look
    },
    permissionContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    message: {
        textAlign: 'center',
        color: '#FF6B00',
        fontFamily: 'SpaceMono',
        fontSize: 18,
        marginBottom: 20,
    },
    permissionButton: {
        borderWidth: 2,
        borderColor: '#FF6B00',
        paddingHorizontal: 20,
        paddingVertical: 10,
    },
    permissionButtonText: {
        color: '#FF6B00',
        fontFamily: 'SpaceMono',
        fontWeight: 'bold',
    },
    cameraWrapper: {
        flex: 1,
        margin: 10,
        marginTop: 60,
        marginBottom: 100,
        borderWidth: 4,
        borderColor: '#333',
        borderRadius: 20,
        overflow: 'hidden',
        backgroundColor: '#000',
    },
    camera: {
        flex: 1,
    },
    overlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: 'transparent',
        justifyContent: 'space-between',
        padding: 20,
    },
    topOverlay: {
        flexDirection: 'row',
        justifyContent: 'flex-start',
        alignItems: 'flex-start',
    },
    recContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(0,0,0,0.5)',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    recDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#FF0000',
        marginRight: 6,
    },
    recText: {
        color: '#FFF',
        fontFamily: 'SpaceMono',
        fontSize: 14,
    },
    viewfinderCorners: {
        position: 'absolute',
        top: 20,
        left: 20,
        right: 20,
        bottom: 20,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.3)',
        borderStyle: 'dashed',
    },
    dateStamp: {
        position: 'absolute',
        bottom: 20,
        right: 20,
        alignItems: 'flex-end',
    },
    dateText: {
        color: '#FF6B00', // Classic digital camera orange
        fontSize: 20,
        fontFamily: 'SpaceMono',
        textShadowColor: 'rgba(255, 107, 0, 0.5)',
        textShadowOffset: {width: 0, height: 0},
        textShadowRadius: 5,
        paddingEnd: 5,
    },
    topBar: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 60,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        backgroundColor: '#1a1a1a',
    },
    bottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 120,
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        backgroundColor: '#1a1a1a',
        borderTopWidth: 1,
        borderTopColor: '#333',
    },
    iconButton: {
        padding: 10,
    },
    sideButton: {
        width: 60,
        height: 60,
        justifyContent: 'center',
        alignItems: 'center',
    },
    shutterOuter: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#333',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 4,
        borderColor: '#444',
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: {width: 0, height: 4},
        shadowOpacity: 0.5,
        shadowRadius: 5,
    },
    shutterInner: {
        width: 60,
        height: 60,
        borderRadius: 30,
        backgroundColor: '#FF6B00',
        borderWidth: 2,
        borderColor: '#cc5600',
    },
    confirmButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#28a745',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 30,
        minWidth: 140,
        justifyContent: 'center',
    },
    retakeButton: {
        backgroundColor: '#dc3545',
    },
    confirmButtonText: {
        color: '#FFF',
        fontFamily: 'SpaceMono',
        fontWeight: 'bold',
        marginLeft: 8,
        fontSize: 16,
    },
});
