import {Button, Image, StyleSheet} from 'react-native';
import {signOut} from 'firebase/auth';
import {auth} from '@/firebaseConfig';
import {useAuth} from '@/context/AuthContext';

import {Text, View} from '@/components/Themed';

export default function ModalScreen() {
    const {user} = useAuth();

    const handleSignOut = () => {
        signOut(auth).catch(error => console.error('Sign out error', error));
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>User Profile</Text>
            <View style={styles.separator} lightColor="#eee" darkColor="rgba(255,255,255,0.1)"/>

            {user?.photoURL ? (
                <Image source={{uri: user.photoURL}} style={styles.image}/>
            ) : (
                <View style={[styles.image, {backgroundColor: '#ccc', alignItems: 'center', justifyContent: 'center'}]}>
                    <Text style={{fontSize: 40}}>{user?.displayName?.[0] || 'U'}</Text>
                </View>
            )}

            <Text style={styles.name}>{user?.displayName || 'User'}</Text>
            <Text style={styles.email}>{user?.email}</Text>

            <View style={styles.separator} lightColor="#eee" darkColor="rgba(255,255,255,0.1)"/>

            <Button title="Sign Out" onPress={handleSignOut}/>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    separator: {
        marginVertical: 30,
        height: 1,
        width: '80%',
    },
    image: {
        width: 100,
        height: 100,
        borderRadius: 50,
        marginBottom: 20,
    },
    name: {
        fontSize: 18,
        fontWeight: '600',
        marginBottom: 5,
    },
    email: {
        fontSize: 14,
        color: '#888', // Lighter color for email to look decent in dark mode too?
        // Themed Text handles color, so this might override it if I'm not careful.
        // Actually 'Text' from Themed usually handles light/dark text color.
        // I'll stick to a separate style but maybe rely on Themed for base color if I don't force it too much.
        // But here I'm setting color explicitly.
    }
});
