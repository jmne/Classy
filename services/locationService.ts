import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

export const LOCATION_TASK_NAME = 'background-location-task';

type LocationCallback = (location: Location.LocationObject) => void;
let listeners: LocationCallback[] = [];

export const addLocationListener = (callback: LocationCallback) => {
    listeners.push(callback);
    return () => {
        listeners = listeners.filter(l => l !== callback);
    };
};

// @ts-ignore
TaskManager.defineTask(LOCATION_TASK_NAME, ({data, error}) => {
    if (error) {
        console.error('Background location task error:', error);
        return;
    }
    if (data) {
        const {locations} = data as { locations: Location.LocationObject[] };
        if (locations && locations.length > 0) {
            const latestLocation = locations[locations.length - 1];
            listeners.forEach(callback => callback(latestLocation));
        }
    }
});

export const startLocationTracking = async () => {
    const isStarted = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
    if (isStarted) return;

    const {status: foregroundStatus} = await Location.requestForegroundPermissionsAsync();
    if (foregroundStatus !== 'granted') {
        console.error('Foreground location permission not granted');
        return;
    }

    await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
        accuracy: Location.Accuracy.Balanced,
        timeInterval: 10000, // 10 seconds
        distanceInterval: 10, // 10 meters
    });
};

export const stopLocationTracking = async () => {
    const isTaskRegistered = await TaskManager.isTaskRegisteredAsync(LOCATION_TASK_NAME);
    if (isTaskRegistered) {
        await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
    }
};
