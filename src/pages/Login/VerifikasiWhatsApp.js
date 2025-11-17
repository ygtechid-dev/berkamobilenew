import React, { useState, useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, TextInput, Alert } from 'react-native';
import { Text, Button } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialIcons';
import axios from 'axios';
import { API_URL_WA } from '../../context/APIUrl';

const VerifikasiWhatsApp = ({ navigation, route }) => {
  // Mengambil phoneNumber dan expectedOtp dari route params
  const { phoneNumber, otp: expectedOtp } = route.params || { phoneNumber: '', otp: '' };
  
  console.log('xxxx', expectedOtp);
  
  // Format nomor telepon untuk tampilan (tampilkan hanya 4 digit terakhir)
  const formattedPhone = phoneNumber ? 
    `${phoneNumber.substring(0, 2)}*****${phoneNumber.substring(phoneNumber.length - 4)}` : '';
  
  // State untuk menyimpan input OTP
  const [otpDigits, setOtpDigits] = useState(['', '', '', '', '', '']);
  const [isResendDisabled, setIsResendDisabled] = useState(true);
  const [countdown, setCountdown] = useState(60);
  
  // Refs untuk input OTP
  const inputRefs = useRef([]);
  
  // Timer untuk countdown kirim ulang OTP
  useEffect(() => {
    if (countdown > 0 && isResendDisabled) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1);
      }, 1000);
      
      return () => clearTimeout(timer);
    } else if (countdown === 0) {
      setIsResendDisabled(false);
    }
  }, [countdown, isResendDisabled]);
  
  // Fungsi untuk menangani input OTP
  const handleOtpChange = (text, index) => {
    if (text.length <= 1) {
      const newOtp = [...otpDigits];
      newOtp[index] = text;
      setOtpDigits(newOtp);
      
      // Auto-focus ke input berikutnya jika ada input
      if (text.length === 1 && index < 5) {
        inputRefs.current[index + 1].focus();
      }
    }
  };
  
  // Fungsi untuk menangani key press pada input OTP
  const handleKeyPress = (e, index) => {
    // Jika tombol backspace ditekan dan current input kosong, pindah ke input sebelumnya
    if (e.nativeEvent.key === 'Backspace' && index > 0 && otpDigits[index] === '') {
      inputRefs.current[index - 1].focus();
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

  // Fungsi untuk mengirim ulang OTP
  const handleResendOtp = async () => {
    try {
      // Reset countdown
      setCountdown(60);
      setIsResendDisabled(true);
      
      // Generate OTP baru
      const newOTP = generateOTP();
      
   
      
      // Kirim OTP baru melalui WhatsApp API
      await axios.post(`${API_URL_WA}/sendMessage`, {
        remoteJid: phoneNumber + "@s.whatsapp.net",
        text: `*PESAN VERIFIKASI BERKANIAGA APP*\n\nBerikut adalah Kode OTP anda ${newOTP}. Jangan Berikan Kode ini Kepada Siapapun!`
      });
      
      // Perbarui expected OTP
      // Catatan: Dalam aplikasi produksi, sebaiknya state OTP dikelola di backend
      // Anda mungkin perlu memikirkan solusi yang lebih aman
      // Misalnya membuat state untuk menyimpan OTP baru
      route.params.otp = newOTP;
      
      // Reset semua input OTP
      setOtpDigits(['', '', '', '', '', '']);
      inputRefs.current[0].focus();
      
      // Notifikasi ke pengguna
      Alert.alert('Info', 'Kode OTP baru telah dikirim ke WhatsApp Anda');
    } catch (error) {
      console.error('Error mengirim ulang OTP:', error);
      Alert.alert('Error', 'Gagal mengirim ulang kode OTP. Silakan coba lagi.');
    }
  };
  
  // Fungsi untuk validasi OTP
  const validateOtp = () => {
    // Gabungkan digit OTP yang diinput
    const inputtedOtp = otpDigits.join('');
    
    // Validasi panjang OTP
    if (inputtedOtp.length !== 6) {
      Alert.alert('Error', 'Silakan masukkan 6 digit kode OTP');
      return;
    }
    
    // Validasi kesesuaian OTP dengan yang diharapkan
    if (inputtedOtp === expectedOtp) {
      // OTP valid, lanjut ke halaman berikutnya
      navigation.push('Panduan', {
        phoneNumber: phoneNumber
      });
    } else {
      // OTP tidak valid
      Alert.alert('Error', 'Kode OTP tidak valid. Silakan periksa kembali.');
    }
  };

  return (
    <View style={styles.container}>
      {/* Tombol Back */}
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
        <Icon name="arrow-back" size={24} color="black" />
      </TouchableOpacity>

      {/* Judul */}
      <Text style={styles.title}>Verifikasi</Text>

      {/* Sub Judul */}
      <Text style={styles.subtitle}>
        Kode OTP sudah dikirim ke nomor{' '}
      </Text>
      <Text style={styles.phoneNumber}>{formattedPhone}</Text>

      {/* OTP Input Manual */}
      <View style={styles.otpContainer}>
        {otpDigits.map((digit, index) => (
          <TextInput
            key={index}
            ref={el => inputRefs.current[index] = el}
            style={styles.otpBox}
            keyboardType="numeric"
            maxLength={1}
            value={digit}
            onChangeText={(text) => handleOtpChange(text, index)}
            onKeyPress={(e) => handleKeyPress(e, index)}
          />
        ))}
      </View>

      {/* Kirim Ulang */}
      <TouchableOpacity 
        onPress={handleResendOtp} 
        disabled={isResendDisabled}
      >
        <Text style={styles.resendText}>
          Belum mendapatkan kode? {' '}
          <Text style={[styles.resendLink, isResendDisabled && styles.disabledText]}>
            {isResendDisabled ? `Kirim Ulang (${countdown}s)` : 'Kirim Ulang'}
          </Text>
        </Text>
      </TouchableOpacity>

      {/* Tombol Verifikasi */}
      <Button
        mode="contained"
        style={styles.continueButton}
        onPress={validateOtp}
      >
        Verifikasi
      </Button>
    </View>
  );
};

export default VerifikasiWhatsApp;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
    padding: 20,
    alignItems: 'center',
  },
  backButton: {
    position: 'absolute',
    top: 20,
    left: 20,
    padding: 10,
    borderRadius: 50,
    backgroundColor: '#F5F5F5',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: 'black',
    marginBottom: 10,
    marginTop: 10
  },
  subtitle: {
    fontSize: 14,
    color: 'gray',
    textAlign: 'center',
    marginBottom: 20,
    marginTop: 40
  },
  phoneNumber: {
    color: '#20B2AA', // Warna Tosca
    fontWeight: 'bold',
    marginTop: -10,
    marginBottom: 24
  },
  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '80%',
    marginBottom: 20,
  },
  otpBox: {
    width: 45,
    height: 50,
    borderWidth: 1,
    borderColor: '#20B2AA',
    borderRadius: 8,
    fontSize: 20,
    textAlign: 'center',
    fontWeight: 'bold',
    color: '#20B2AA',
  },
  resendText: {
    fontSize: 14,
    color: 'gray',
    marginTop: 20,
  },
  resendLink: {
    color: '#20B2AA',
    fontWeight: 'bold',
  },
  disabledText: {
    color: '#A0A0A0',
  },
  continueButton: {
    width: '100%',
    marginTop: 30,
    backgroundColor: '#20B2AA',
    borderRadius: 10,
    paddingVertical: 8,
  },
});