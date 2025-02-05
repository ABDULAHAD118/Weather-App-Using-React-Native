import { View, Text, Image, SafeAreaView, TextInput, TouchableOpacity, ScrollView, Dimensions, Alert, Platform, Linking } from 'react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Colors } from '@/constants/Colors';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { debounce } from 'lodash';
import { fetchLocation, fetchWeatherForecast } from '../api/weather';
import { weatherImages } from '@/constants/weatherImages';
import * as Progress from 'react-native-progress';
import * as Location from 'expo-location';  // 📍 Import Location

export default function HomeScreen() {
    const [showSearch, toggleSearch] = useState(false);
    const [locations, setLocations] = useState<Location[]>([]);
    const [weather, setWeather] = useState<any>({});
    const [loading, setLoading] = useState(true);
    const [permissionDenied, setPermissionDenied] = useState(false);

    interface Location {
        name: string;
        country: string;
    }

    const height = Dimensions.get('window').height;

    const handleSearch = (value: string) => {
        if (value.length > 2) {
            fetchLocation({ cityName: value }).then((data) => {
                if (data && Array.isArray(data)) {
                    setLocations(data);
                } else {
                    setLocations([]);
                }
            });
        }
    };

    const handleTextDebounce = useCallback(debounce(handleSearch, 1200), []);

    const fetchMyWeatherData = async () => {
        setLoading(true);
        setPermissionDenied(false);

        try {
            // ✅ Check current permission status
            const { status, canAskAgain } = await Location.getForegroundPermissionsAsync();

            if (status !== 'granted') {
                if (canAskAgain) {
                    // 🚀 Request permission again if allowed
                    const { status: newStatus } = await Location.requestForegroundPermissionsAsync();
                    if (newStatus !== 'granted') {
                        Alert.alert('Error', 'Permission to access location was denied.');
                        setLoading(false);
                        setPermissionDenied(true);
                        return;
                    }
                } else {
                    // ❗ Permission denied permanently, guide user to settings
                    Alert.alert(
                        'Permission Required',
                        'Location permission is permanently denied. Please enable it from settings.',
                        [
                            { text: 'Cancel', style: 'cancel' },
                            {
                                text: 'Open Settings',
                                onPress: () => {
                                    if (Platform.OS === 'ios') {
                                        Linking.openURL('app-settings:'); // iOS settings
                                    } else {
                                        Linking.openSettings(); // Android settings
                                    }
                                },
                            },
                        ]
                    );
                    setLoading(false);
                    setPermissionDenied(true);
                    return;
                }
            }

            // ✅ Get current location
            const location = await Location.getCurrentPositionAsync({});
            const { latitude, longitude } = location.coords;

            // 🌤️ Fetch weather data
            const data = await fetchWeatherForecast({
                lat: latitude,
                lon: longitude,
            });

            setWeather(data);
        } catch (error) {
            Alert.alert('Error', 'Please enable location services or check your connection.');
            setPermissionDenied(true);
        } finally {
            setLoading(false); // Ensure loading is stopped in all cases
        }
    };


    useEffect(() => {
        fetchMyWeatherData();
    }, []);

    const handleLocation = (loc: Location) => {
        setLocations([]);
        toggleSearch(false);
        setLoading(true);
        fetchWeatherForecast({
            cityName: loc.name
        }).then((data) => {
            setWeather(data);
            setLoading(false);
        });
    };

    const { current, location } = weather;

    return (
        <View className="flex-1 relative">
            <StatusBar style="light" />
            <Image blurRadius={70} source={require('../assets/images/bg.png')} className="absolute w-full h-full" />
            {permissionDenied ? (
                <View className="flex-1 justify-center items-center">
                    <Text className="text-white text-xl mb-4">Please Enable The Location.</Text>
                    <TouchableOpacity
                        onPress={fetchMyWeatherData}
                        style={{ backgroundColor: Colors.bgWhite(0.3) }}
                        className="rounded-lg p-4 flex flex-row items-center justify-evenly"
                    >
                        <MaterialIcons name="my-location" size={25} color={'white'} />
                        <Text className="text-white ml-2 text-lg">Enable Location</Text>
                    </TouchableOpacity>
                </View>
            ) : loading ? (
                <View className="flex-1 flex-row justify-center items-center">
                    <Progress.CircleSnail thickness={5} size={100} color="white" />
                </View>
            ) : (
                <SafeAreaView className="flex flex-1 mt-12">
                    <View style={{ height: 60 }} className="mx-4 relative z-50">
                        <View
                            className="flex-row justify-end items-center rounded-full"
                            style={{ backgroundColor: showSearch ? Colors.bgWhite(0.2) : 'transparent' }}
                        >
                            {showSearch ? (
                                <TextInput
                                    onChangeText={handleTextDebounce}
                                    placeholder="Search City"
                                    placeholderTextColor={'lightgray'}
                                    className="pl-6 h-16 flex-1 text-base text-white"
                                />
                            ) : null}
                            <TouchableOpacity
                                onPress={() => toggleSearch(!showSearch)}
                                className="rounded-full p-3 m-1"
                                style={{ backgroundColor: Colors.bgWhite(0.3) }}
                            >
                                <MaterialIcons name="search" size={25} color={'white'} />
                            </TouchableOpacity>
                        </View>

                        {locations?.length > 0 && showSearch ? (
                            <View className="absolute w-full bg-gray-300 top-16 rounded-3xl">
                                {locations.map((loc, index) => (
                                    <TouchableOpacity
                                        onPress={() => handleLocation(loc)}
                                        key={index}
                                        className={'flex-row items-center border-0 p-3 px-4 mb-1'}
                                    >
                                        <MaterialIcons name="location-on" size={20} color={'gray'} />
                                        <Text className="text-black text-lg ml-2">
                                            {loc?.name}, {loc?.country}
                                        </Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        ) : null}
                    </View>
                    <ScrollView className='flex flex-1' contentContainerStyle={{ justifyContent: 'space-around' }} showsVerticalScrollIndicator={false}>
                        <View className='flex justify-around' style={{ height: height - 67 }}>
                            <View className='mx-4'>
                                <Text className='text-white text-center text-2xl font-bold'>{location?.name}
                                    <Text className='text-lg font-semibold text-gray-300'>
                                        , {location?.country}
                                    </Text>
                                </Text>
                                <View className='flex-row justify-center my-10'>
                                    <Image source={weatherImages[current?.condition?.text as keyof typeof weatherImages || 'other']} className='w-48 h-48' />
                                </View>
                                <View className=''>
                                    <Text className='p-3 text-center font-bold text-white text-6xl'>
                                        {current?.temp_c}&#176;
                                    </Text>
                                    <Text className='text-center  text-white text-xl tracking-widest my-7'>
                                        {current?.condition?.text}
                                    </Text>
                                </View>
                                <View className='flex-row justify-between mx-4'>
                                    <View className='flex-row space-x-2 items-center'>
                                        <Image source={require('../assets/icons/wind.png')} className='h-6 w-6' />
                                        <Text className='text-white font-semibold text-base ml-2 '>
                                            {current?.wind_kph}km
                                        </Text>
                                    </View>
                                    <View className='flex-row space-x-2 items-center'>
                                        <Image source={require('../assets/icons/drop.png')} className='h-6 w-6' />
                                        <Text className='text-white font-semibold text-base ml-2'>
                                            {current?.humidity}%
                                        </Text>
                                    </View>
                                    <View className='flex-row space-x-2 items-center'>
                                        <Image source={require('../assets/icons/sun.png')} className='h-6 w-6' />
                                        <Text className='text-white font-semibold text-base ml-2'>
                                            {weather?.forecast?.forecastday?.[0]?.astro?.sunrise}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                            <View className='mb-2 space-y-3'>
                                <View className='flex-row items-center m-5 '>
                                    <MaterialIcons name='calendar-month' size={22} color={'white'} />
                                    <Text className='text-white  ml-2'>Daily Forecast</Text>
                                </View>
                                <ScrollView horizontal showsHorizontalScrollIndicator={false}>

                                    {
                                        weather?.forecast?.forecastday?.map((day: {
                                            date?: string;
                                            day?: {
                                                condition?: {
                                                    text?: string;
                                                };
                                                avgtemp_c?: number;
                                            };
                                        }, index: number) => {
                                            let date = new Date(day?.date || '');
                                            let options: Intl.DateTimeFormatOptions = { weekday: 'long' };
                                            let dayName = date.toLocaleDateString('en-US', options);
                                            dayName.split(',')[0];
                                            return (
                                                <View key={index} className='flex justify-center items-center w-32 rounded-2xl py-3 space-y-1 mx-2' style={{ backgroundColor: Colors.bgWhite(0.15) }}>
                                                    <Image source={weatherImages[day?.day?.condition?.text as keyof typeof weatherImages || 'other']} className='h-11 w-11' />
                                                    <Text className='text-center text-white'>{dayName}</Text>
                                                    <Text className='text-center text-white text-xl font-semibold'>{day?.day?.avgtemp_c}&#176;</Text>
                                                    <Text className='text-center text-white'>{day?.day?.condition?.text}</Text>
                                                </View>
                                            )
                                        })
                                    }
                                </ScrollView>
                            </View>
                        </View>
                    </ScrollView>
                </SafeAreaView>
            )}
        </View>
    );
}
