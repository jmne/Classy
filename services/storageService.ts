import {db} from '@/firebaseConfig';
import {File} from 'expo-file-system';
import {fetch} from "expo/fetch";
import {addDoc, collection} from "@firebase/firestore";

export const uploadUserImage = async (
    uri: string,
    userId: string,
    token: string,
    location?: { latitude: number; longitude: number },
    dimensions?: { width: number; height: number }
) => {

    try {
        // // 1. Get binary data using Expo FileSystem File API
        const file = new File("file://" + uri);

        const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.jpg`;

        const imageData = {
            userId: userId || 'unknown',
            downloadURL: '',
            fileName: fileName || '',
            createdAt: new Date().toISOString(),
            location: location ?? null,
            dimensions: dimensions ?? null,
            originalUri: uri || "",
        };

        const form = new FormData();
        form.append("file", file);
        form.append("metadata", JSON.stringify(imageData)); // if needed by your backend

        const data = await fetch("http://35.207.182.216/images/", {
            method: "POST",
            headers: {
                'Content-Type': 'multipart/form-data',
                'Accept': 'application/json',
                'Authorization': 'Bearer ' + token
            },
            body: form,
        }).then(res => res.text()).catch(err => console.log(err)).finally(() => console.log("Upload attempt finished"));

        console.log("User:", token)
        console.log("Upload response data:", data);

        const collectionRef = collection(db, 'photos');

        console.log('Saving metadata to Firestore collection:', collectionRef);

        const docRef = await addDoc(collectionRef, imageData);

        return {
            id: docRef.id,
            ...imageData,
        };
    } catch (error) {
        console.error('Error uploading image:', error);
        throw error;
    }
};
