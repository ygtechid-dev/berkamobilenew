import React, { useState, useEffect, useRef } from 'react';
import { View, Image, StyleSheet, TouchableOpacity, ActivityIndicator, TextInput as RNTextInput } from 'react-native';
import { Text, Button } from 'react-native-paper';
import Logo from '../../assets/logoberkan.png';
import axios from 'axios';
import { API_URL } from '../../context/APIUrl';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

const VerifikasiLogin = ({ route, navigation }) => {
  // Ambil data dari halaman sebelumnya
  const { phoneNumber, otp, userData, isRegistration, userRole } = route.params;
  
  console.log('====================================');
  console.log('otp', otp);
  console.log('====================================');

  // API WhatsApp Configuration
  const WA_API_URL = 'https://app.notif.my.id/api/v2/send-message';
  const WA_API_KEY = '8NOH52TIhEzcE8ubso1759837121236';
  
  // State untuk input kode OTP
  const [otpInputs, setOtpInputs] = useState(['', '', '', '', '', '']);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState('');
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  
  // Ref untuk setiap input OTP
  const inputRefs = useRef([]);
  
  // Efek untuk countdown timer
  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => {
        setTimer(prevTimer => prevTimer - 1);
      }, 1000);
      
      return () => clearInterval(interval);
    } else {
      setCanResend(true);
    }
  }, [timer]);
  
  // Efek untuk fokus ke input pertama saat komponen dimuat
  useEffect(() => {
    if (inputRefs.current[0]) {
      setTimeout(() => {
        inputRefs.current[0].focus();
      }, 300);
    }
  }, []);
  
  // Fungsi untuk mengganti format nomor telepon
  const formatPhoneNumber = (number) => {
    if (number.startsWith('62')) {
      return '0' + number.substring(2);
    }
    return number;
  };
  
  // Fungsi untuk menghasilkan kode OTP random (6 digit)
  const generateOTP = () => {
    const digits = '0123456789';
    let newOTP = '';
    
    for (let i = 0; i < 6; i++) {
      newOTP += digits[Math.floor(Math.random() * 10)];
    }
    
    return newOTP;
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
  
  // Handler untuk input OTP
  const handleOtpChange = (text, index) => {
    // Hanya terima angka
    if (!/^\d*$/.test(text)) return;
    
    // Update state otpInputs
    const newOtpInputs = [...otpInputs];
    newOtpInputs[index] = text;
    setOtpInputs(newOtpInputs);
    
    // Jika bukan input terakhir dan input tidak kosong, fokus ke input berikutnya
    if (index < 5 && text) {
      inputRefs.current[index + 1].focus();
    }
    
    // Jika semua input terisi, verifikasi OTP secara otomatis
    if (index === 5 && text) {
      const fullOTP = [...newOtpInputs.slice(0, 5), text].join('');
      if (fullOTP.length === 6) {
        // Tunggu sedikit untuk efek visual
        setTimeout(() => {
          handleVerifyOTP(fullOTP);
        }, 300);
      }
    }
  };
  
  // Handler untuk tombol backspace
  const handleKeyPress = (e, index) => {
    if (e.nativeEvent.key === 'Backspace') {
      // Jika input kosong dan bukan input pertama, fokus ke input sebelumnya
      if (index > 0 && !otpInputs[index]) {
        inputRefs.current[index - 1].focus();
      }
    }
  };
  
  // Fungsi untuk mengirim ulang OTP
  const handleResendOTP = async () => {
    try {
      setCanResend(false);
      setTimer(60);
      setError('');
      
      // Generate kode OTP baru
      const newOTP = generateOTP();
      
      // Kirim pesan WhatsApp dengan kode OTP baru menggunakan API baru
      const otpMessage = isRegistration 
        ? `*KODE VERIFIKASI PENDAFTARAN BERKANIAGA APP*\n\nBerikut adalah kode OTP untuk pendaftaran Anda: ${newOTP}\n\nJangan berikan kode ini kepada siapapun!`
        : `*KODE VERIFIKASI BERKANIAGA APP*\n\nBerikut adalah kode OTP untuk login Anda: ${newOTP}\n\nJangan berikan kode ini kepada siapapun!`;
      
      await sendWhatsAppMessage(phoneNumber, otpMessage);
      
      // Update route params dengan OTP baru
      route.params.otp = newOTP;
      
      // Reset input OTP
      setOtpInputs(['', '', '', '', '', '']);
      
      // Fokus ke input pertama
      if (inputRefs.current[0]) {
        inputRefs.current[0].focus();
      }
    } catch (error) {
      console.error('Error saat mengirim ulang OTP:', error);
      setError('Gagal mengirim ulang kode OTP. Silakan coba lagi.');
      setCanResend(true);
    }
  };
  
  // Fungsi untuk verifikasi OTP
  const handleVerifyOTP = async (manualOTP = null) => {
    // Gabungkan input OTP atau gunakan parameter manualOTP jika ada
    const enteredOTP = manualOTP || otpInputs.join('');
    
    // Validasi OTP
    if (enteredOTP.length !== 6) {
      setError('Silakan masukkan 6 digit kode OTP');
      return;
    }
    
    // Mulai proses verifikasi
    setIsVerifying(true);
    setError('');
    
    try {
      // Bandingkan OTP yang dimasukkan dengan OTP yang dikirim
      if (enteredOTP === otp) {
        // Generate token random
        const token = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        
        // Simpan nomor telepon di AsyncStorage
        await AsyncStorage.setItem('@phone', phoneNumber);
        
        if (isRegistration) {
          // Jika ini adalah proses pendaftaran, arahkan ke halaman Register
          navigation.replace('Panduan', { phoneNumber });
        } else {
          // Jika ini adalah proses login
          if (userData) {
            // Simpan token dan data user ke AsyncStorage
            await AsyncStorage.setItem('@auth_token', token);
            await AsyncStorage.setItem('@user_data', JSON.stringify(userData));
            
            console.log('userD', userData);

            // Navigasi ke halaman utama berdasarkan role
            if (userData.role === 'investor') {
              navigation.replace('Home');
            } else if (userData.role === 'nasabah') {
              navigation.replace('HomePageCust');
            }
          } else {
            // Jika userData tidak ada, coba dapatkan dari API
            const response = await axios.get(`${API_URL}/api/kreditur/${phoneNumber}`);
            
            if (response.data) {
              // Simpan token dan data user ke AsyncStorage
              await AsyncStorage.setItem('@auth_token', token);
              await AsyncStorage.setItem('@user_data', JSON.stringify(response.data));
              
              // Navigasi ke halaman utama berdasarkan role
              if (response.data.role === 'investor') {
                navigation.replace('Home');
              } else if (response.data.role === 'kreditur') {
                navigation.replace('HomePageCust');
              }
            } else {
              throw new Error('User data not found');
            }
          }
        }
      } else {
        setError('Kode OTP tidak valid. Silakan periksa kembali atau kirim ulang.');
      }
    } catch (error) {
      console.error('Error saat verifikasi OTP:', error);
      
      if (error.response) {
        setError(error.response.data.error || 'Verifikasi gagal. Silakan coba lagi.');
      } else if (error.request) {
        setError('Server tidak merespons. Periksa koneksi internet Anda.');
      } else {
        setError(error.message || 'Terjadi kesalahan. Silakan coba lagi.');
      }
    } finally {
      setIsVerifying(false);
    }
  };
  
  return (
    <View style={styles.container}>
      {/* Logo */}
      <Image source={Logo} style={styles.logo} />
      
      {/* Header */}
      <Text style={styles.title}>Verifikasi WhatsApp</Text>
      
      {/* Informasi Nomor */}
      <Text style={styles.subTitle}>
        Kode verifikasi telah dikirim ke nomor WhatsApp
      </Text>
      <Text style={styles.phoneNumber}>{formatPhoneNumber(phoneNumber)}</Text>
      
      {/* OTP Input */}
      <View style={styles.otpContainer}>
        {otpInputs.map((digit, index) => (
          <RNTextInput
            key={index}
            style={[
              styles.otpInput,
              digit ? styles.otpInputFilled : null,
              error && !digit ? styles.otpInputError : null
            ]}
            value={digit}
            onChangeText={(text) => handleOtpChange(text, index)}
            onKeyPress={(e) => handleKeyPress(e, index)}
            keyboardType="numeric"
            maxLength={1}
            ref={el => inputRefs.current[index] = el}
          />
        ))}
      </View>
      
      {/* Error Message */}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      
      {/* Resend Code */}
      <View style={styles.resendContainer}>
        <Text style={styles.resendText}>Tidak menerima kode? </Text>
        {canResend ? (
          <TouchableOpacity onPress={handleResendOTP}>
            <Text style={styles.resendButton}>Kirim ulang</Text>
          </TouchableOpacity>
        ) : (
          <Text style={styles.timerText}>Kirim ulang dalam {timer}s</Text>
        )}
      </View>
      
      {/* Verifikasi Button */}
      {isVerifying ? (
        <ActivityIndicator size="large" color="#2ABCB4" style={styles.loader} />
      ) : (
        <Button 
          mode="contained" 
          style={styles.button} 
          labelStyle={{ color: 'white' }}
          onPress={() => handleVerifyOTP()}
          disabled={otpInputs.some(digit => !digit)} // Disable jika ada input yang kosong
        >
          Verifikasi
        </Button>
      )}
      
      {/* Kembali */}
      <TouchableOpacity 
        style={styles.backButton} 
        onPress={() => navigation.goBack()}
        disabled={isVerifying}
      >
        <Icon name="arrow-left" size={20} color="#2ABCB4" />
        <Text style={styles.backText}>Kembali</Text>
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
    marginBottom: 20,
    resizeMode: 'contain',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  subTitle: {
    fontSize: 14,
    color: 'gray',
    textAlign: 'center',
  },
  phoneNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 5,
    marginBottom: 30,
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 30,
  },
  otpInput: {
    width: 45,
    height: 50,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ccc',
    textAlign: 'center',
    fontSize: 20,
    fontWeight: 'bold',
    backgroundColor: '#f9f9f9',
  },
  otpInputFilled: {
    borderColor: '#2ABCB4',
    backgroundColor: '#E6F7F6',
  },
  otpInputError: {
    borderColor: 'red',
  },
  errorText: {
    color: 'red',
    marginBottom: 10,
    textAlign: 'center',
  },
  resendContainer: {
    flexDirection: 'row',
    marginBottom: 30,
    alignItems: 'center',
  },
  resendText: {
    color: 'gray',
    fontSize: 14,
  },
  resendButton: {
    color: '#2ABCB4',
    fontWeight: 'bold',
    fontSize: 14,
  },
  timerText: {
    color: 'gray',
    fontSize: 14,
  },
  button: {
    width: '100%',
    backgroundColor: '#2ABCB4',
    padding: 8,
    borderRadius: 20,
    color: 'white'
  },
  loader: {
    marginVertical: 10,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
  },
  backText: {
    color: '#2ABCB4',
    marginLeft: 5,
    fontSize: 14,
  },
});

export default VerifikasiLogin;