import React, { useState } from 'react';
import { View, TextInput, StyleSheet, TouchableOpacity, ScrollView, Image, Alert } from 'react-native';
import { Text, Button, Switch } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialIcons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { launchImageLibrary } from 'react-native-image-picker';
import axios from 'axios';
import { API_URL, API_URL_LOCAL, API_URL_WA } from '../../context/APIUrl';
import AsyncStorage from '@react-native-async-storage/async-storage';

const InvestorSignUp = ({ navigation, route }) => {
  // Access the password from route params if it exists
  const {phoneNumber} = route.params;
  const passwords = route.params?.passwords || '';
  
  const [isLoading, setIsLoading] = useState(false);
  const [fotoKTP, setFotoKTP] = useState(null);
  
  // API WhatsApp Configuration (sama seperti di Login)
  const WA_API_URL = 'https://app.notif.my.id/api/v2/send-message';
  const WA_API_KEY = '8NOH52TIhEzcE8ubso1759837121236';
  
  // Form fields sesuai dengan struktur tabel user_investor
  const [formData, setFormData] = useState({
    nama_lengkap: '',
    no_ktp: '',
    alamat: '',
    alamat_lengkap: '',
    kota_kabupaten_kecamatan: '',
    kelurahan_desa: '',
    kode_pos: '',
    bank_transfer: '',
    nomor_rekening: '',
    nomor_hp: phoneNumber || '',
    link_gds: ''
  });

  // Generate User ID otomatis
  const generateUserId = () => {
    const timestamp = Date.now().toString();
    const randomNum = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `INV-${timestamp.slice(-5)}${randomNum}`;
  };

  const pickImage = () => {
    launchImageLibrary({ 
      mediaType: 'photo', 
      quality: 0.8,
      includeBase64: false
    }, (response) => {
      if (!response.didCancel && response.assets && response.assets.length > 0) {
        setFotoKTP(response.assets[0]);
      }
    });
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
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

  // Fungsi untuk mengirim pesan WhatsApp menggunakan API yang sama dengan Login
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

  // Function to submit investor data to API
  const submitInvestorData = async () => {
    // Validate required fields
    if (!formData.nama_lengkap || !formData.no_ktp || !formData.alamat || 
        !formData.nomor_rekening || !formData.bank_transfer || !fotoKTP) {
      Alert.alert('Validasi', 'Field yang wajib diisi: Nama Lengkap, No KTP, Alamat, Bank, Nomor Rekening, dan Foto KTP');
      return;
    }

    setIsLoading(true);

    try {
      // Create FormData for multipart/form-data submission
      const formDataToSend = new FormData();

      // Add generated user_id
      const userId = generateUserId();
      formDataToSend.append('user_id', userId);

      // Add all form fields
      Object.keys(formData).forEach(key => {
        if (formData[key] && formData[key] !== '') {
          formDataToSend.append(key, formData[key]);
        }
      });
      
      // Set nomor_hp to phoneNumber if not filled
      if (!formData.nomor_hp) {
        formDataToSend.append('nomor_hp', phoneNumber);
      }
      
      // Add role and auth data
      formDataToSend.append('role', 'investor');
      
      // Add password if it exists
      if (passwords) {
        formDataToSend.append('password', passwords);
      }

      // Use phone number as login number
      formDataToSend.append('nomor_login', phoneNumber);
      
      // Add KTP image
      if (fotoKTP) {
        formDataToSend.append('link_ktp', {
          uri: fotoKTP.uri,
          type: fotoKTP.type || 'image/jpeg',
          name: fotoKTP.fileName || 'ktp_investor.jpg'
        });
      }

      // Log what we're sending (for debugging)
      console.log('Sending investor data to server...');

      // Send data to API - Updated endpoint
      const response = await axios.post(`${API_URL}/api/investor/user_investor`, formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      console.log('API Response:', response.data);

      // Kirim notifikasi WhatsApp ke admin menggunakan fungsi yang sama dengan Login
      try {
        // Konversi nomor admin ke format 62
        const adminPhone = convertPhoneNumber('089518002012');
        
        const adminMessage = `*PEMBERITAHUAN PENDAFTARAN INVESTOR BARU*\n\nAda investor baru mendaftar di Berkaniaga App:\n\nUser ID: ${userId}\nNama: ${formData.nama_lengkap}\nNo KTP: ${formData.no_ktp}\nNo. HP: ${phoneNumber}\nBank: ${formData.bank_transfer}\nNo. Rekening: ${formData.nomor_rekening}\n\nSilahkan cek di portal admin Berkaniaga untuk detail lebih lanjut.\n\nTerimakasih.`;
        
        await sendWhatsAppMessage(adminPhone, adminMessage);
        console.log('WhatsApp notification sent to admin');
      } catch (waError) {
        console.error('Error sending WhatsApp notification:', waError);
        // Continue execution even if WhatsApp notification fails
      }

      // Show success message
      Alert.alert(
        "Pendaftaran Berhasil",
        `Akun investor Anda berhasil dibuat dengan User ID: ${userId}`,
        [{ 
          text: "OK", 
          onPress: async () => {
            await AsyncStorage.setItem('@phone', phoneNumber);
            navigation.push('VerifPage', { 
              userData: response.data,
              nomorLogin: phoneNumber,
              userType: 'investor'
            });
          }
        }]
      );
      
    } catch (error) {
      console.error('Error submitting investor data:', error);
      
      let errorMessage = 'Terjadi kesalahan saat mendaftar';
      
      if (error.response) {
        console.error('Server error:', error.response?.data);
        errorMessage = error.response?.data?.error || errorMessage;
      } else if (error.request) {
        console.error('No response from server:', error.request);
        errorMessage = 'Tidak ada respons dari server';
      }
      
      Alert.alert("Pendaftaran Gagal", errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Tombol Back */}
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
        <Icon name="arrow-back" size={24} color="black" />
      </TouchableOpacity>

      {/* Judul */}
      <Text style={styles.title}>Daftar Investor</Text>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View>
          <Text style={styles.subtitle}>
            Silahkan Isi Data Berikut
          </Text>

          {/* Upload KTP */}
          <TouchableOpacity 
            style={[styles.uploadContainer, !fotoKTP && styles.uploadRequired]}
            onPress={pickImage}
          >
            {fotoKTP ? (
              <Image source={{ uri: fotoKTP.uri }} style={styles.previewImage} />
            ) : (
              <>
                <Icon name="image" size={50} color="teal" />
                <Text>Unggah Foto KTP</Text>
                <Button 
                  mode="outlined" 
                  onPress={pickImage} 
                  style={{ marginTop: 12, borderColor: '#20B2AA' }} 
                  textColor="#20B2AA"
                >
                  Pilih Foto
                </Button>
                <Text style={styles.requiredText}>*Wajib</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Data Wajib Section */}
          <Text style={styles.sectionTitle}>Data Wajib</Text>

          {/* Nama Lengkap Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Nama Lengkap</Text>
            <View style={styles.passwordWrapper}>
              <TextInput
                style={styles.input}
                placeholder="Isi Nama Lengkap"
                value={formData.nama_lengkap}
                onChangeText={(value) => handleInputChange('nama_lengkap', value)}
              />
            </View>
          </View>

          {/* NIK Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Nomor Induk Kependudukan</Text>
            <View style={styles.passwordWrapper}>
              <TextInput
                style={styles.input}
                placeholder="Isi NIK"
                value={formData.no_ktp}
                onChangeText={(value) => handleInputChange('no_ktp', value)}
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* Bank Transfer Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Bank</Text>
            <View style={styles.passwordWrapper}>
              <TextInput
                style={styles.input}
                placeholder="Isi Nama Bank (contoh: BCA, BRI, Mandiri)"
                value={formData.bank_transfer}
                onChangeText={(value) => handleInputChange('bank_transfer', value)}
              />
            </View>
          </View>

          {/* Nomor Rekening Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Nomor Rekening</Text>
            <View style={styles.passwordWrapper}>
              <TextInput
                style={styles.input}
                placeholder="Isi Nomor Rekening"
                value={formData.nomor_rekening}
                onChangeText={(value) => handleInputChange('nomor_rekening', value)}
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* Alamat Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Alamat</Text>
            <View style={styles.passwordWrapper}>
              <TextInput
                style={styles.input}
                placeholder="Isi Alamat (contoh: Jl. Sudirman No. 123)"
                value={formData.alamat}
                onChangeText={(value) => handleInputChange('alamat', value)}
                multiline
                numberOfLines={2}
              />
            </View>
          </View>

          {/* Data Tambahan Section */}
          <Text style={styles.sectionTitle}>Data Tambahan</Text>

          {/* Alamat Lengkap Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Alamat Lengkap</Text>
            <View style={styles.passwordWrapper}>
              <TextInput
                style={styles.input}
                placeholder="Alamat lengkap dengan RT/RW, Kelurahan"
                value={formData.alamat_lengkap}
                onChangeText={(value) => handleInputChange('alamat_lengkap', value)}
                multiline
                numberOfLines={3}
              />
            </View>
          </View>

          {/* Kota/Kabupaten/Kecamatan Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Kota/Kabupaten/Kecamatan</Text>
            <View style={styles.passwordWrapper}>
              <TextInput
                style={styles.input}
                placeholder="Contoh: Jakarta Selatan"
                value={formData.kota_kabupaten_kecamatan}
                onChangeText={(value) => handleInputChange('kota_kabupaten_kecamatan', value)}
              />
            </View>
          </View>

          {/* Kelurahan/Desa Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Kelurahan/Desa</Text>
            <View style={styles.passwordWrapper}>
              <TextInput
                style={styles.input}
                placeholder="Isi Kelurahan/Desa"
                value={formData.kelurahan_desa}
                onChangeText={(value) => handleInputChange('kelurahan_desa', value)}
              />
            </View>
          </View>

          {/* Kode Pos Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Kode Pos</Text>
            <View style={styles.passwordWrapper}>
              <TextInput
                style={styles.input}
                placeholder="Isi Kode Pos"
                value={formData.kode_pos}
                onChangeText={(value) => handleInputChange('kode_pos', value)}
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* Nomor HP Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Nomor HP</Text>
            <View style={styles.passwordWrapper}>
              <TextInput
                style={styles.input}
                placeholder="Isi Nomor HP"
                value={formData.nomor_hp}
                onChangeText={(value) => handleInputChange('nomor_hp', value)}
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* Link Google Drive Input */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Link Google Drive (Dokumen Pendukung)</Text>
            <View style={styles.passwordWrapper}>
              <TextInput
                style={styles.input}
                placeholder="https://drive.google.com/..."
                value={formData.link_gds}
                onChangeText={(value) => handleInputChange('link_gds', value)}
                keyboardType="url"
              />
            </View>
          </View>

          {/* Tombol Lanjutkan */}
          <Button 
            mode="contained" 
            style={styles.continueButton} 
            onPress={submitInvestorData}
            loading={isLoading}
            disabled={isLoading}
          >
            {isLoading ? 'Memproses...' : 'Lanjutkan'}
          </Button>
        </View>
      </ScrollView>
    </View>
  );
};

export default InvestorSignUp;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
    padding: 20,
  },
  backButton: {
    position: 'absolute',
    top: 20,
    left: 20,
    padding: 10,
    borderRadius: 50,
    backgroundColor: '#F5F5F5',
    zIndex: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: 'black',
    textAlign: 'center',
    marginTop: 7,
  },
  subtitle: {
    fontSize: 14,
    color: 'gray',
    textAlign: 'center',
    marginTop: 30,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#20B2AA',
    marginTop: 20,
    marginBottom: 15,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: 'bold',
    color: 'black',
    marginBottom: 5,
  },
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 10,
  },
  input: {
    flex: 1,
    minHeight: 50,
    fontSize: 16,
    color: 'black',
    textAlignVertical: 'top',
    paddingTop: 15
  },
  icon: {
    padding: 10,
  },
  hint: {
    fontSize: 12,
    color: 'gray',
    marginTop: 5,
  },
  uploadContainer: {
    borderWidth: 1,
    borderColor: '#20B2AA',
    borderStyle: 'dashed',
    padding: 20,
    alignItems: 'center',
    borderRadius: 10,
    marginBottom: 20,
  },
  uploadRequired: {
    borderColor: '#ff6b6b',
    backgroundColor: 'rgba(255, 107, 107, 0.05)'
  },
  requiredText: {
    color: 'red',
    marginTop: 3,
    fontSize: 12
  },
  previewImage: {
    width: 150,
    height: 150,
    borderRadius: 5
  },
  switchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    padding: 10,
    borderRadius: 8,
    marginBottom: 20,
  },
  switchLabel: {
    flex: 1,
    fontSize: 16,
    color: 'black',
    marginLeft: 10,
  },
  continueButton: {
    width: '100%',
    backgroundColor: '#20B2AA',
    borderRadius: 10,
    paddingVertical: 10,
    marginBottom: 30
  },
});