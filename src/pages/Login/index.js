import React, { useState, useEffect } from 'react';
import { View, Image, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { Text, TextInput, Button } from 'react-native-paper';
import Logo from '../../assets/logoberkan.png';
import axios from 'axios';
import { API_URL } from '../../context/APIUrl';
import AsyncStorage from '@react-native-async-storage/async-storage';

const Login = ({ navigation }) => {
  // State untuk menampung inputan nomor handphone
  const [phoneNumber, setPhoneNumber] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  // API WhatsApp Configuration
  const WA_API_URL = 'https://app.notif.my.id/api/v2/send-message';
  const WA_API_KEY = '8NOH52TIhEzcE8ubso1759837121236';
  
  // Cek apakah sudah login saat komponen dimount
  useEffect(() => {
    checkLoginStatus();
  }, []);
  
  // Fungsi untuk memeriksa status login
  const checkLoginStatus = async () => {
    try {
      const token = await AsyncStorage.getItem('@auth_token');
      const userData = await AsyncStorage.getItem('@user_data');
      
      if (token && userData) {
        const parsedUserData = JSON.parse(userData);
        
        // Redirect berdasarkan role
        if (parsedUserData.role === 'investor') {
          navigation.replace('Home');
        } else if (parsedUserData.role === 'nasabah') {
          navigation.replace('HomePageCust');
        }
      }
    } catch (error) {
      console.error('Error checking login status:', error);
    }
  };
  
  // Fungsi untuk menghasilkan kode OTP random (6 digit)
  const generateOTP = () => {
    const digits = '0123456789';
    let OTP = '';
    
    for (let i = 0; i < 6; i++) {
      OTP += digits[Math.floor(Math.random() * 10)];
    }
    
    return OTP;
  };
  
  // Fungsi untuk mengkonversi nomor HP dari format 08xxx menjadi 628xxx (untuk WhatsApp)
  const convertPhoneNumber = (number) => {
    // Hapus semua spasi dan karakter non-digit
    let cleanNumber = number.replace(/\D/g, '');
    
    // Jika nomor dimulai dengan '0', ganti dengan '62'
    if (cleanNumber.startsWith('0')) {
      cleanNumber = '62' + cleanNumber.substring(1);
    } 
    // Jika nomor belum memiliki kode negara, tambahkan '62'
    else if (!cleanNumber.startsWith('62')) {
      cleanNumber = '62' + cleanNumber;
    }
    
    return cleanNumber;
  };
  
  // Fungsi untuk mengkonversi nomor HP dari format 62xxx menjadi 08xxx (untuk API)
  const convertToLocalFormat = (number) => {
    // Hapus semua spasi dan karakter non-digit
    let cleanNumber = number.replace(/\D/g, '');
    
    // Jika nomor dimulai dengan '62', ganti dengan '0'
    if (cleanNumber.startsWith('62')) {
      cleanNumber = '0' + cleanNumber.substring(2);
    }
    // Jika nomor belum dimulai dengan '0', tambahkan '0'
    else if (!cleanNumber.startsWith('0')) {
      cleanNumber = '0' + cleanNumber;
    }
    
    return cleanNumber;
  };
  
  // Fungsi untuk mengirim pesan WhatsApp menggunakan API baru
  const sendWhatsAppMessage = async (phoneNumber, message) => {
    try {
      const response = await axios.post(WA_API_URL, {
        apikey: WA_API_KEY,
        mtype: 'text',
        receiver: phoneNumber,
        text: message
      });
      
      console.log('WhatsApp message sent successfully:', response.data);
      return true;
    } catch (error) {
      console.error('Error sending WhatsApp message:', error);
      throw new Error('Gagal mengirim pesan WhatsApp. Silakan coba lagi.');
    }
  };
  
  // Handler untuk perubahan input nomor handphone
  const handlePhoneNumberChange = (text) => {
    setPhoneNumber(text);
    // Reset error saat input berubah
    if (error) setError('');
  };
  
  // Fungsi untuk validasi login ke kedua API
  const validateLogin = async (formattedPhoneNumber) => {
    let userData = null;
    let userRole = null;
    
    // Konversi ke format lokal (08xxx) untuk API
    const localPhoneNumber = convertToLocalFormat(formattedPhoneNumber);
    
    console.log('====================================');
    console.log('nowalogin', localPhoneNumber);
    console.log('====================================');
    try {
      // Coba login sebagai nasabah terlebih dahulu
      const nasabahResponse = await axios.post(`${API_URL}/api/auth/nasabah/login`, {
        nomor_wa: localPhoneNumber
      });
      
      if (nasabahResponse.data && nasabahResponse.data.user) {
        userData = nasabahResponse.data.user;
        userRole = 'nasabah';
        return { userData, userRole };
      }
    } catch (nasabahError) {
      // Jika gagal login sebagai nasabah, coba sebagai investor
      console.log('Nasabah login failed, trying investor...');
    }
    
    try {
      // Coba login sebagai investor
      const investorResponse = await axios.post(`${API_URL}/api/auth/investor/login`, {
        nomor_hp: localPhoneNumber
      });
      
      if (investorResponse.data && investorResponse.data.user) {
        userData = investorResponse.data.user;
        userRole = 'investor';
        return { userData, userRole };
      }
    } catch (investorError) {
      // Jika keduanya gagal, lempar error
      console.log('Investor login also failed');
    }
    
    // Jika keduanya tidak berhasil, return null
    return { userData: null, userRole: null };
  };
  
  // Handler untuk tombol Login
  const handleSubmit = async () => {
    // Validasi nomor handphone
    if (!phoneNumber.trim()) {
      setError('Nomor handphone tidak boleh kosong');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      // Konversi nomor handphone ke format 62
      const formattedPhoneNumber = convertPhoneNumber(phoneNumber);
      
      // Validasi login ke kedua API
      const { userData, userRole } = await validateLogin(formattedPhoneNumber);
      
      if (userData && userRole) {
        // Jika berhasil login (pengguna terdaftar)
        // Generate OTP untuk verifikasi
        const randomOTP = generateOTP();
        
        // Kirim OTP via WhatsApp menggunakan API baru
        const otpMessage = `*KODE VERIFIKASI BERKANIAGA APP*\n\nBerikut adalah kode OTP untuk login Anda: ${randomOTP}\n\nJangan berikan kode ini kepada siapapun!`;
        
        await sendWhatsAppMessage(formattedPhoneNumber, otpMessage);
        
        // Simpan nomor handphone untuk digunakan nanti
        await AsyncStorage.setItem('@phone', formattedPhoneNumber);
        
        // Navigasi ke halaman verifikasi
        navigation.navigate('VerifikasiLogin', { 
          phoneNumber: formattedPhoneNumber,
          otp: randomOTP,
          userData: userData,
          userRole: userRole
        });
      } else {
        // Jika nomor tidak terdaftar di kedua API, tampilkan pilihan untuk daftar
        Alert.alert(
          "Nomor Tidak Terdaftar",
          "Nomor handphone belum terdaftar. Apakah Anda ingin mendaftar?",
          [
            {
              text: "Tidak",
              style: "cancel"
            },
            {
              text: "Ya, Daftar Sekarang",
              onPress: async () => {
                try {
                  console.log('Memulai proses pendaftaran...');
                  setLoading(true);
                  
                  // Generate OTP untuk verifikasi pendaftaran
                  const randomOTP = generateOTP();
                  
                  // Kirim OTP via WhatsApp menggunakan API baru
                  const registrationMessage = `*KODE VERIFIKASI PENDAFTARAN BERKANIAGA APP*\n\nBerikut adalah kode OTP untuk pendaftaran Anda: ${randomOTP}\n\nJangan berikan kode ini kepada siapapun!`;
                  
                  await sendWhatsAppMessage(formattedPhoneNumber, registrationMessage);
                  
                  // Navigasi ke halaman verifikasi untuk pendaftaran
                  navigation.navigate('VerifikasiLogin', { 
                    phoneNumber: formattedPhoneNumber,
                    otp: randomOTP,
                    isRegistration: true
                  });
                  
                  setLoading(false);
                } catch (error) {
                  console.error('Error saat mengirim OTP:', error);
                  setError('Gagal mengirim kode OTP. Silakan coba lagi.');
                  setLoading(false);
                }
              }
            }
          ]
        );
      }
    } catch (error) {
      console.error('Error dalam proses login:', error);
      
      if (error.response) {
        setError(error.response.data.error || 'Login gagal. Silakan coba lagi.');
      } else if (error.request) {
        setError('Server tidak merespons. Periksa koneksi internet Anda.');
      } else {
        setError(error.message || 'Terjadi kesalahan. Silakan coba lagi.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Logo */}
      <Image source={Logo} style={styles.logo} />

      <Text style={styles.title}>Masuk ke Akun Anda</Text>

      {/* Input Nomor Handphone */}
      <TextInput
        label="Nomor Handphone"
        mode="flat"
        keyboardType="phone-pad"
        style={styles.input}
        value={phoneNumber}
        onChangeText={handlePhoneNumberChange}
        placeholder="Contoh: 08123456789"
        theme={{ 
          colors: { 
            background: 'transparent', 
            text: 'black', 
            primary: '#2CBCB4' // Warna Tosca
          } 
        }}
      />

      {/* Error message */}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {/* Informasi */}
      <Text style={styles.infoText}>
        Dengan melanjutkan, Anda akan menerima kode verifikasi melalui WhatsApp untuk memastikan keamanan akun Anda.
      </Text>

      {/* Button login */}
      {loading ? (
        <ActivityIndicator size="large" color="#2ABCB4" style={styles.loader} />
      ) : (
        <Button 
          mode="contained" 
          style={styles.button} 
          onPress={handleSubmit}
        >
          Lanjutkan dengan WhatsApp
        </Button>
      )}

      {/* Link Bantuan */}
      <TouchableOpacity onPress={() => navigation.navigate("BantuanScreen")}>
        <Text style={styles.helpText}>
          Butuh bantuan? <Text style={styles.helpLink}>Hubungi kami</Text>
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
  },
  logo: {
    width: 200,
    height: 100,
    marginBottom: 30,
    resizeMode: 'contain',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#333',
  },
  input: {
    width: '100%',
    marginBottom: 10,
    backgroundColor: 'transparent',
    color: 'black'
  },
  errorText: {
    color: 'red',
    marginBottom: 10,
    textAlign: 'center',
  },
  infoText: {
    textAlign: 'center',
    color: 'gray',
    fontSize: 12,
    marginBottom: 20,
  },
  button: {
    width: '100%',
    backgroundColor: '#2ABCB4',
    padding: 8,
    borderRadius: 20,
  },
  loader: {
    marginVertical: 10,
  },
  helpText: {
    marginTop: 20,
    color: 'gray',
    fontSize: 14,
  },
  helpLink: {
    color: '#2ABCB4',
    fontWeight: 'bold',
  },
});

export default Login;