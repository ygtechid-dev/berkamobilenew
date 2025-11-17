import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import React, { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Logo from '../../assets/logoberkan.png';
import axios from 'axios';
import { API_URL } from '../../context/APIUrl';

const SplashScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkUserSession = async () => {
      try {
        // Check if phone number exists in AsyncStorage
        const phoneNumber = await AsyncStorage.getItem('@phone');
        
        if (phoneNumber) {
          // Phone number exists, check user data from AsyncStorage
          try {
            const user = await AsyncStorage.getItem('@user_data');
            const usrs = JSON.parse(user);
            console.log('User ID from AsyncStorage:', usrs.id);
            
            // First, try to get user data as nasabah
            try {
              const nasabahResponse = await axios.get(`${API_URL}/api/nasabah/${usrs.id}`);
              
              if (nasabahResponse.data.data) {
                console.log('NASABAH DATA:', nasabahResponse.data.data);

                // Navigate based on user role - nasabah
                if (nasabahResponse.data.data.cicilan_per_bulan) {
                  navigation.replace('HomePageCust');
                } else {
                  navigation.replace('Home');
                }
                return; // Exit here if nasabah found
              }
            } catch (nasabahError) {
              // If nasabah API fails, try investor
              console.log('Nasabah not found, trying investor...');
              console.error('Nasabah error:', nasabahError.response?.data || nasabahError.message);
            }

            // If nasabah not found, try investor
            try {
              const investorResponse = await axios.get(`${API_URL}/api/investor/${usrs.id}`);
              
              if (investorResponse.data.data) {
                console.log('INVESTOR DATA:', investorResponse.data.data);
                
                // Navigate to investor home
                navigation.replace('Home');
                return; // Exit here if investor found
              }
            } catch (investorError) {
              console.log('Investor also not found');
              console.error('Investor error:', investorError.response?.data || investorError.message);
            }

            // If both nasabah and investor not found, go to login
            console.log('User not found in both nasabah and investor APIs');
            navigation.replace('Login');
            
          } catch (parseError) {
            // Error parsing user data from AsyncStorage
            console.error('Error parsing user data from AsyncStorage:', parseError);
            navigation.replace('Login');
          }
        } else {
          // No phone number found, navigate to GetStarted
          console.log('No phone number found in AsyncStorage');
          setTimeout(() => {
            navigation.replace('GetStarted');
          }, 2000);
        }
      } catch (error) {
        console.error('Error checking user session:', error);
        // In case of error, navigate to GetStarted
        navigation.replace('GetStarted');
      } finally {
        setLoading(false);
      }
    };

    checkUserSession();
  }, [navigation]);

  return (
    <View style={styles.container}>
      <View style={styles.logoContainer}>
        <Image source={Logo} style={styles.logo} />
      </View>
      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator 
            size="large" 
            color="#2CBCB4" 
            style={styles.loader} 
          />
          <Text style={styles.loadingText}>Memuat...</Text>
        </View>
      )}
    </View>
  );
};

export default SplashScreen;

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: 'white', 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  logoContainer: { 
    alignItems: 'center' 
  },
  logo: { 
    width: 230, 
    height: 100 
  },
  loadingContainer: {
    alignItems: 'center',
    marginTop: 30
  },
  loader: {
    marginBottom: 10
  },
  loadingText: {
    color: '#666',
    fontSize: 14
  },
  txtHead: { 
    color: 'black', 
    fontWeight: 'bold', 
    fontSize: 24, 
    marginTop: 20, 
    marginBottom: 20 
  },
});