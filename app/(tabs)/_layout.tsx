import React from 'react';
import {Ionicons} from '@expo/vector-icons';
import {Tabs, useSegments} from 'expo-router';
import Colors from '@/constants/Colors';
import {Platform} from 'react-native';
import * as Location from 'expo-location';


function TabBarIcon(props: {
    name: React.ComponentProps<typeof Ionicons>['name'];
    color: string;
    focused: boolean;
}) {
    return (
        <Ionicons
            size={28}
            name={props.name}
            color={props.color}
            style={{marginBottom: -15}}
        />
    );
}

export default function TabLayout() {
    const segment = useSegments();

    const activeColor = Colors.accent.gold;
    const inactiveColor = '#666';
    Location.getCurrentPositionAsync()

    return (
        <Tabs
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: activeColor,
                tabBarInactiveTintColor: inactiveColor,
                tabBarShowLabel: false,
                tabBarStyle: {
                    position: 'absolute',
                    bottom: Platform.OS === 'ios' ? 25 : 15,

                    height: 54,
                    borderRadius: 32,
                    marginHorizontal: 90,
                    backgroundColor: 'rgba(26, 26, 26, 0.95)',
                    borderTopWidth: 0,
                    elevation: 8,
                    shadowColor: '#000',
                    shadowOffset: {width: 0, height: 4},
                    shadowOpacity: 0.15,
                    shadowRadius: 12,
                    paddingBottom: 0,
                    display: segment[1] === 'camera' ? 'none' : 'flex',
                },
            }}>
            <Tabs.Screen
                name="index"
                options={{
                    tabBarIcon: ({color, focused}) => (
                        <TabBarIcon name={focused ? "images" : "images-outline"} color={color} focused={focused}/>
                    ),
                }}
            />
            <Tabs.Screen
                name="camera"
                options={{
                    tabBarIcon: ({color, focused}) => (
                        <TabBarIcon name={focused ? "camera" : "camera-outline"} color={color} focused={focused}/>
                    ),
                }}
            />
            <Tabs.Screen
                name="map"
                options={{
                    tabBarIcon: ({color, focused}) => (
                        <TabBarIcon name={focused ? "map" : "map-outline"} color={color} focused={focused}/>
                    ),
                }}
            />
        </Tabs>
    );
}
