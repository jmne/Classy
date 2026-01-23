import {StyleSheet} from 'react-native';
import {View} from '@/components/Themed';
import Globe3D, {MarkerData} from '@/components/Globe3D';
import * as Location from "expo-location";
import {useEffect, useState} from "react";
import {addLocationListener} from "@/services/locationService";
import {useAuth} from "@/context/AuthContext";

const API_BASE_URL = "http://35.207.182.216";

interface BackendImage {
    id: string;
    image_metadata: {
        location?: {
            latitude: number;
            longitude: number;
        };
    };
}

export default function Map() {
    const [userLocation, setUserLocation] = useState<Location.LocationObject | null>(null);
    const [imageMarkers, setImageMarkers] = useState<MarkerData[]>([]);
    const {user} = useAuth();

    const fetchImageMarkers = async () => {
        if (!user) return;
        try {
            const token = await user.getIdToken();
            const response = await fetch(`${API_BASE_URL}/images/`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json',
                }
            });

            if (!response.ok) throw new Error('Failed to fetch images');

            const data: BackendImage[] = await response.json();

            const rawMarkers = data
                .filter(img => img.image_metadata.location);

            // Simple clustering logic
            const clusters: { [key: string]: MarkerData } = {};
            const CLUSTER_THRESHOLD = 0.1; // Degrees

            rawMarkers.forEach(img => {
                const lat = img.image_metadata.location!.latitude;
                const lon = img.image_metadata.location!.longitude;

                // Find or create a cluster
                let foundClusterKey = Object.keys(clusters).find(key => {
                    const c = clusters[key];
                    return Math.abs(c.latitude - lat) < CLUSTER_THRESHOLD &&
                        Math.abs(c.longitude - lon) < CLUSTER_THRESHOLD;
                });

                if (foundClusterKey) {
                    clusters[foundClusterKey].count = (clusters[foundClusterKey].count || 1) + 1;
                } else {
                    const key = `${lat.toFixed(2)}_${lon.toFixed(2)}`;
                    clusters[key] = {
                        id: img.id,
                        name: 'Photo Cluster',
                        latitude: lat,
                        longitude: lon,
                        color: '#FF6B00',
                        count: 1
                    };
                }
            });

            setImageMarkers(Object.values(clusters));
        } catch (error) {
            console.error('Error fetching image markers:', error);
        }
    };

    useEffect(() => {
        fetchImageMarkers();
        const interval = setInterval(fetchImageMarkers, 3000);
        return () => clearInterval(interval);
    }, [user]);

    useEffect(() => {
        // Get initial location
        Location.getLastKnownPositionAsync().then(loc => {
            if (loc) {
                setUserLocation(loc);
            } else {
                Location.getCurrentPositionAsync({accuracy: Location.Accuracy.Balanced}).then(currentLoc => {
                    if (currentLoc) setUserLocation(currentLoc);
                });
            }
        });

        // Subscribe to updates
        const removeListener = addLocationListener((location) => {
            setUserLocation(location);
        });

        return () => removeListener();
    }, []);

    const locationMarker: MarkerData | null = userLocation ?
        {
            id: 'user_location',
            name: 'You are here',
            latitude: userLocation.coords.latitude,
            longitude: userLocation.coords.longitude,
            color: '#00ffff' // Cyan for user location
        } : null;

    let markers: MarkerData[] = [...imageMarkers];

    if (locationMarker) {
        markers = [...markers, locationMarker];
    }

    return (
        <View style={styles.container}>
            <Globe3D markers={markers}/>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});
