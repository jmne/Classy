import React, {Suspense, useEffect, useMemo, useRef, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Canvas, useFrame} from '@react-three/fiber';
import {OrbitControls} from "@react-three/drei";
import ExpoTHREE, {THREE} from "expo-three";
import {Asset} from "expo-asset";
import {File, Paths} from 'expo-file-system';

// -----------------------------------------------------------------------------
// Constants & Types
// -----------------------------------------------------------------------------

// ts-ignore
(global as any).Image = undefined;

const GLOBE_RADIUS = 2;

const EARTH_IMAGES = {
    color: require("@/assets/images/earth.xjpg"),
    night: require("@/assets/images/earth_nightmap.xjpg"),
    normal: require("@/assets/images/earth_normal_map.xjpg"),
    specular: require("@/assets/images/earth_specular_map.xjpg"),
    clouds: require("@/assets/images/earth_clouds.xjpg"),
};

export interface MarkerData {
    id: string;
    name: string;
    latitude: number;
    longitude: number;
    color: string;
    count?: number;
}

// -----------------------------------------------------------------------------
// Helper Functions
// -----------------------------------------------------------------------------

/**
 * Converts Latitude and Longitude to 3D Cartesian coordinates.
 * Assumes Y-axis is up.
 */
function latLongToVector3(lat: number, lon: number, radius: number): [number, number, number] {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);

    const x = -(radius * Math.sin(phi) * Math.cos(theta));
    const z = (radius * Math.sin(phi) * Math.sin(theta));
    const y = (radius * Math.cos(phi));

    return [x, y, z];
}

// -----------------------------------------------------------------------------
// Sub-Components
// -----------------------------------------------------------------------------

function StarBackground() {
    const starsRef = useRef<THREE.Points>(null);

    const [positions, sizes] = useMemo(() => {
        const count = 5000;
        const positions = new Float32Array(count * 3);
        const sizes = new Float32Array(count);
        for (let i = 0; i < count; i++) {
            const r = 5 + Math.random() * 50;
            const theta = 2 * Math.PI * Math.random();
            const phi = Math.acos(2 * Math.random() - 1);
            positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
            positions[i * 3 + 2] = r * Math.cos(phi);
            sizes[i] = Math.random() * 2;
        }
        return [positions, sizes];
    }, []);

    useFrame((state, delta) => {
        if (starsRef.current) {
            starsRef.current.rotation.y += delta * 0.02; // Very slow rotation
            starsRef.current.rotation.x += 0;
        }
    });

    return (
        <points ref={starsRef}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={positions.length / 3}
                    array={positions}
                    itemSize={3}
                    args={[positions, 3]}
                />
            </bufferGeometry>
            <pointsMaterial
                size={0.02}
                color="white"
                transparent
                opacity={1}
                sizeAttenuation={true}
            />
        </points>
    );
}

function GlobeGroup({markers}: { markers: MarkerData[] }) {
    const groupRef = useRef<THREE.Group>(null);
    const cloudsRef = useRef<THREE.Mesh>(null);
    const [textures, setTextures] = useState<{
        color: THREE.Texture;
        night: THREE.Texture;
        normal: THREE.Texture;
        specular: THREE.Texture;
        clouds: THREE.Texture;
    } | null>(null);

    useEffect(() => {
        async function loadAssets() {
            try {
                const assets = await Asset.loadAsync([
                    EARTH_IMAGES.color,
                    EARTH_IMAGES.night,
                    EARTH_IMAGES.normal,
                    EARTH_IMAGES.specular,
                    EARTH_IMAGES.clouds,
                ]);

                console.log(assets[0])

                if (assets && assets.length === 5) {
                    const loadTexture = async (asset: Asset): Promise<THREE.Texture> => {
                        if (!asset.localUri) {
                            await asset.downloadAsync();
                        }

                        const fileName = `globe_${asset.name}.jpg`;
                        const targetFile = new File(Paths.cache, fileName);

                        if (!targetFile.exists) {
                            let sourceUri = asset.localUri || asset.uri;
                            if (sourceUri && !sourceUri.includes("://")) {
                                sourceUri = `file://${sourceUri}`;
                            }

                            try {
                                const sourceFile = new File(sourceUri);
                                sourceFile.copy(targetFile);
                            } catch (e) {
                                console.warn("Failed to copy globe asset to cache", e);
                                // Fallback: try loading original asset
                                return await ExpoTHREE.loadAsync(asset);
                            }
                        }

                        const cachedAsset = Asset.fromURI(targetFile.uri);
                        // @ts-ignore
                        cachedAsset.localUri = targetFile.uri;
                        cachedAsset.width = 8192;
                        cachedAsset.height = 4096;

                        const a = new Asset(
                            {
                                name: cachedAsset.name,
                                type: "jpg",
                                uri: cachedAsset.localUri,
                                width: cachedAsset.width,
                                height: cachedAsset.height
                            }
                        );

                        return await ExpoTHREE.loadAsync(a);
                    }
                    console.log("Globe assets loaded from cache");
                    const colorTexture = await loadTexture(assets[0]);
                    const nightTexture = await loadTexture(assets[1]);
                    const normalTexture = await loadTexture(assets[2]);
                    const specularTexture = await loadTexture(assets[3]);
                    const cloudsTexture = await loadTexture(assets[4]);
                    console.log("Color texture loaded");

                    setTextures({
                        color: colorTexture,
                        night: nightTexture,
                        normal: normalTexture,
                        specular: specularTexture,
                        clouds: cloudsTexture,
                    });
                }
            } catch (e) {
                console.warn("Failed to load globe assets", e);
            }
        }

        loadAssets();
    }, []);

    useFrame((state, delta) => {
        if (groupRef.current) {
            groupRef.current.rotation.y += delta * 0.05; // Slow rotation
        }
        if (cloudsRef.current) {
            cloudsRef.current.rotation.y += delta * 0.07; // Clouds rotate slightly faster
        }
    });

    if (!textures) {
        return <PlaceholderEarth/>;
    }

    return (
        <group>
            <group ref={groupRef}>
                <Suspense fallback={<PlaceholderEarth/>}>
                    <Earth textures={textures}/>
                </Suspense>
                <Markers markers={markers}/>
            </group>
            <Suspense fallback={null}>
                <Clouds ref={cloudsRef} texture={textures.clouds}/>
            </Suspense>
            <Atmosphere/>
        </group>
    );
}

function PlaceholderEarth() {
    return (
        <mesh>
            <sphereGeometry args={[GLOBE_RADIUS, 32, 32]}/>
            <meshStandardMaterial
                color="#1a3a5a"
                roughness={0.7}
                metalness={0.2}
            />
        </mesh>
    );
}

function Earth({textures}: {
    textures: { color: THREE.Texture; night: THREE.Texture; normal: THREE.Texture; specular: THREE.Texture }
}) {
    return (
        <mesh>
            <sphereGeometry args={[GLOBE_RADIUS, 64, 64]}/>
            <meshStandardMaterial
                map={textures.color}
                emissiveMap={textures.night}
                emissive={new THREE.Color(0xffff88)}
                emissiveIntensity={1.5}
                normalMap={textures.normal}
                normalMapType={THREE.TangentSpaceNormalMap}
                normalScale={new THREE.Vector2(10.5, 10.5)}
                lightMap={textures.specular}
                lightMapIntensity={0.1}
                roughness={0.7}
                metalness={0.2}
            />
        </mesh>
    );
}

const Clouds = React.forwardRef<THREE.Mesh, { texture: THREE.Texture }>(({texture}, ref) => {
    // @ts-ignore
    return (
        <mesh ref={ref}>
            <sphereGeometry args={[GLOBE_RADIUS + 0.03, 64, 64]}/>
            <meshStandardMaterial
                alphaMap={texture}
                transparent={true}
                depthWrite={false}
                opacity={0.4}
                color="white"
            />
        </mesh>
    );
});

function Atmosphere() {
    return (
        <mesh>
            <sphereGeometry args={[GLOBE_RADIUS + 0.1, 64, 64]}/>
            <meshPhongMaterial
                color="#00aaff"
                transparent
                opacity={0.1}
                side={THREE.BackSide}
                blending={THREE.AdditiveBlending}
            />
        </mesh>
    );
}

function Markers({markers}: { markers: MarkerData[] }) {

    return (
        <>
            {markers.map((marker) => {

                // Base position on surface (slightly offset)
                const surfacePos = latLongToVector3(marker.latitude, marker.longitude, GLOBE_RADIUS + 0.01);

                // Tip position for the pin/pole
                const tipPos = latLongToVector3(marker.latitude, marker.longitude, GLOBE_RADIUS + 0.15);
                const [x, y, z] = surfacePos;
                const [tx, ty, tz] = tipPos;

                return (
                    <group key={marker.id}>

                        {/* Internal pole: from center to surface */}
                        <line>
                            <bufferGeometry>
                                <bufferAttribute
                                    attach="attributes-position"
                                    count={2}
                                    itemSize={3}
                                    args={[new Float32Array([0, 0, 0, x, y, z]), 3]}
                                />
                            </bufferGeometry>
                            <lineBasicMaterial color={marker.color} transparent opacity={0.2}/>
                        </line>

                        {/* The Pin/Pole sticking out */}
                        <line>
                            <bufferGeometry>
                                <bufferAttribute
                                    attach="attributes-position"
                                    count={2}
                                    itemSize={3}
                                    args={[new Float32Array([x, y, z, tx, ty, tz]), 3]}
                                />
                            </bufferGeometry>
                            <lineBasicMaterial color={marker.color} linewidth={2}/>
                        </line>

                        {/* Base Dot */}
                        <mesh position={surfacePos}>
                            <sphereGeometry args={[0.02, 16, 16]}/>
                            <meshStandardMaterial color={marker.color}/>
                        </mesh>

                        {/* Glowing Tip */}
                        <mesh position={tipPos}>
                            <sphereGeometry
                                args={[0.035 * (marker.count && marker.count > 1 ? 1 + Math.log10(marker.count) : 1), 16, 16]}/>
                            <meshStandardMaterial
                                color={marker.count && marker.count > 1 ? "#FFD700" : marker.color}
                                emissive={marker.count && marker.count > 1 ? "#FFD700" : marker.color}
                                emissiveIntensity={marker.count && marker.count > 1 ? 3 : 2}
                                toneMapped={false}
                            />
                        </mesh>

                        {/* Outer Glow for Tip */}
                        <mesh position={tipPos}>
                            <sphereGeometry
                                args={[0.07 * (marker.count && marker.count > 1 ? 1 + Math.log10(marker.count) : 1), 16, 16]}/>
                            <meshBasicMaterial
                                color={marker.count && marker.count > 1 ? "#FFD700" : marker.color}
                                transparent
                                opacity={0.2}
                            />
                        </mesh>
                    </group>
                );
            })}
        </>
    );
}

// -----------------------------------------------------------------------------
// Main Component
// -----------------------------------------------------------------------------

interface Globe3DProps {
    markers?: MarkerData[]
}

export default function Globe3D({markers = []}: Globe3DProps) {
    return (
        <View style={styles.container}>
            <Canvas camera={{position: [0, 0, 9], fov: 45}}
                    onCreated={(state) => {
                        const _gl = state.gl.getContext()
                        const pixelStorei = _gl.pixelStorei.bind(_gl)
                        _gl.pixelStorei = function (...args) {
                            const [parameter] = args
                            switch (parameter) {
                                case _gl.UNPACK_FLIP_Y_WEBGL:
                                    return pixelStorei(...args)
                            }
                        }
                    }}
            >
                {/* Lights */}
                <ambientLight intensity={0.5}/>
                <directionalLight position={[3, 5, 5]} intensity={1}/>

                {/* Scene Content */}
                <StarBackground/>
                <GlobeGroup markers={markers}/>

                <Suspense fallback={null}>
                    <OrbitControls enablePan={false} enableZoom={false} rotateSpeed={0.5}/>
                </Suspense>

            </Canvas>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000000', // Starry black background
    },
});
