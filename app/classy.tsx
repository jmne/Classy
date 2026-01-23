import {Image, StyleSheet, TouchableOpacity} from 'react-native';
import {SafeAreaView} from "react-native-safe-area-context";
import {useRouter} from "expo-router";
import {Ionicons} from "@expo/vector-icons";
import {Text, View, useThemeColor} from "@/components/Themed";

export default function Classy() {
    const router = useRouter();
    const iconColor = useThemeColor({}, 'text');

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.topHeader}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="chevron-back" size={28} color={iconColor}/>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>About</Text>
                <View style={{width: 28}}/>
            </View>
            <View style={styles.content}>
                <Image source={require("../assets/images/icon.png")} style={styles.image}/>
                <Text style={styles.appName}>Classy</Text>
                <Text style={styles.description}>Your personal photo journey, visualized on a 3D globe.</Text>
            </View>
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
    content: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingBottom: 100,
    },
    image: {
        width: 120,
        height: 120,
        borderRadius: 30,
        marginBottom: 20,
    },
    appName: {
        fontSize: 32,
        fontWeight: 'bold',
        marginBottom: 10,
    },
    description: {
        fontSize: 16,
        textAlign: 'center',
        paddingHorizontal: 40,
        opacity: 0.7,
    }
});
