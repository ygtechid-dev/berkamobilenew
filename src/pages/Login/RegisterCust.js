import React, { useState } from 'react';
import { View, TextInput, StyleSheet, TouchableOpacity, ScrollView, Image, Alert, Platform } from 'react-native';
import { Text, Button, Switch, RadioButton } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { launchImageLibrary } from 'react-native-image-picker';
import axios from 'axios';
import { API_URL, API_URL_WA } from '../../context/APIUrl';
import DatePicker from 'react-native-date-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';

const RegisterCust = ({ navigation, route }) => {
  const { passwords, phoneNumber } = route.params;
  const [form, setForm] = useState({
    nama_lengkap: '',
    tempat_lahir: '',
    tanggal_lahir: '',
    jenis_kelamin: 'L',
    nomor_ktp: '',
    status_pernikahan: '',
    nama_ibu_kandung: '',
    pendidikan_terakhir: '',
    email: '',
    nomor_wa: '',
    nomor_hp: '',
    nomor_hp_keluarga: '',
    hubungan_keluarga: '',
    provinsi_ktp: '',
    kota_kabupaten_ktp: '',
    kelurahan_desa_ktp: '',
    kode_pos_ktp: '',
    alamat_lengkap_ktp: '',
    domisili_sesuai_ktp: true,
    provinsi_domisili: '',
    kota_kabupaten_domisili: '',
    kelurahan_desa_domisili: '',
    kode_pos_domisili: '',
    gmaps_tempat_tinggal: '',
    jenis_pekerjaan: '',
    nama_instansi_perusahaan: '',
    alamat_kantor: '',
    lama_bekerja_tahun: '',
    penghasilan_per_bulan: '',
    memiliki_cicilan_lain: false,
    instansi_pemberi_cicilan: '',
    cicilan_per_bulan: '',
    sisa_cicilan_bulan: '',
    tahu_berka_dari: '',
    keterangan: ''
  });

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [date, setDate] = useState(new Date());
  const [fotoKTP, setFotoKTP] = useState(null);
  const [fotoSelfie, setFotoSelfie] = useState(null);
  const [kartuPegawai, setKartuPegawai] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Field configuration
  const fieldLabels = {
    nama_lengkap: 'Nama Lengkap',
    tempat_lahir: 'Tempat Lahir',
    tanggal_lahir: 'Tanggal Lahir',
    jenis_kelamin: 'Jenis Kelamin',
    nomor_ktp: 'Nomor KTP',
    status_pernikahan: 'Status Pernikahan',
    nama_ibu_kandung: 'Nama Ibu Kandung',
    pendidikan_terakhir: 'Pendidikan Terakhir',
    email: 'Email',
    nomor_wa: 'Nomor WhatsApp',
    nomor_hp: 'Nomor HP',
    nomor_hp_keluarga: 'Nomor HP Keluarga',
    hubungan_keluarga: 'Hubungan Keluarga',
    provinsi_ktp: 'Provinsi KTP',
    kota_kabupaten_ktp: 'Kota/Kabupaten KTP',
    kelurahan_desa_ktp: 'Kelurahan/Desa KTP',
    kode_pos_ktp: 'Kode Pos KTP',
    alamat_lengkap_ktp: 'Alamat Lengkap KTP',
    provinsi_domisili: 'Provinsi Domisili',
    kota_kabupaten_domisili: 'Kota/Kabupaten Domisili',
    kelurahan_desa_domisili: 'Kelurahan/Desa Domisili',
    kode_pos_domisili: 'Kode Pos Domisili',
    gmaps_tempat_tinggal: 'Link Google Maps Tempat Tinggal',
    jenis_pekerjaan: 'Jenis Pekerjaan',
    nama_instansi_perusahaan: 'Nama Instansi/Perusahaan',
    alamat_kantor: 'Alamat Kantor',
    lama_bekerja_tahun: 'Lama Bekerja (Tahun)',
    penghasilan_per_bulan: 'Penghasilan Per Bulan',
    instansi_pemberi_cicilan: 'Instansi Pemberi Cicilan',
    cicilan_per_bulan: 'Cicilan Per Bulan',
    sisa_cicilan_bulan: 'Sisa Cicilan (Bulan)',
    tahu_berka_dari: 'Tahu Berka Dari',
    keterangan: 'Keterangan'
  };

  const numericFields = [
    'nomor_ktp', 'nomor_wa', 'nomor_hp', 'nomor_hp_keluarga', 
    'kode_pos_ktp', 'kode_pos_domisili', 'penghasilan_per_bulan', 
    'cicilan_per_bulan', 'sisa_cicilan_bulan', 'lama_bekerja_tahun'
  ];

  const requiredFields = [
    'nama_lengkap', 'jenis_kelamin', 'tanggal_lahir', 'tempat_lahir', 
    'nomor_ktp', 'email', 'nomor_wa'
  ];

  const personalFields = ['status_pernikahan', 'nama_ibu_kandung', 'pendidikan_terakhir', 'nomor_hp', 'nomor_hp_keluarga', 'hubungan_keluarga'];
  const addressFields = ['provinsi_ktp', 'kota_kabupaten_ktp', 'kelurahan_desa_ktp', 'kode_pos_ktp', 'alamat_lengkap_ktp'];
  const domisiliFields = ['provinsi_domisili', 'kota_kabupaten_domisili', 'kelurahan_desa_domisili', 'kode_pos_domisili', 'gmaps_tempat_tinggal'];
  const workFields = ['jenis_pekerjaan', 'nama_instansi_perusahaan', 'alamat_kantor', 'lama_bekerja_tahun', 'penghasilan_per_bulan'];
  const cicilanFields = ['instansi_pemberi_cicilan', 'cicilan_per_bulan', 'sisa_cicilan_bulan'];

  // Generate ID Member
  const generateIdMember = () => {
    const timestamp = Date.now().toString();
    const randomNum = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `BERKA-${timestamp.slice(-5)}${randomNum}`;
  };

  // Handle domisili sesuai KTP toggle
  const handleDomisiliToggle = (value) => {
    if (value) {
      setForm({
        ...form,
        domisili_sesuai_ktp: value,
        provinsi_domisili: form.provinsi_ktp,
        kota_kabupaten_domisili: form.kota_kabupaten_ktp,
        kelurahan_desa_domisili: form.kelurahan_desa_ktp,
        kode_pos_domisili: form.kode_pos_ktp
      });
    } else {
      setForm({
        ...form,
        domisili_sesuai_ktp: value,
        provinsi_domisili: '',
        kota_kabupaten_domisili: '',
        kelurahan_desa_domisili: '',
        kode_pos_domisili: ''
      });
    }
  };

  // Handle KTP address change to auto-update domisili if toggle is on
  const handleKTPAddressChange = (key, value) => {
    const updatedForm = { ...form, [key]: value };
    
    if (form.domisili_sesuai_ktp) {
      const domisiliKeyMap = {
        provinsi_ktp: 'provinsi_domisili',
        kota_kabupaten_ktp: 'kota_kabupaten_domisili',
        kelurahan_desa_ktp: 'kelurahan_desa_domisili',
        kode_pos_ktp: 'kode_pos_domisili'
      };
      
      if (domisiliKeyMap[key]) {
        updatedForm[domisiliKeyMap[key]] = value;
      }
    }
    
    setForm(updatedForm);
  };

  const handleImagePick = (setImage) => {
    launchImageLibrary({ 
      mediaType: 'photo', 
      quality: 0.8,
      includeBase64: false,
    }, (response) => {
      if (!response.didCancel && response.assets && response.assets.length > 0) {
        setImage(response.assets[0]);
      }
    });
  };

  const onDateChange = (selectedDate) => {
    setShowDatePicker(false);
    setDate(selectedDate);
    const formattedDate = selectedDate.toISOString().split('T')[0];
    setForm({ ...form, tanggal_lahir: formattedDate });
  };

  const formatDisplayDate = (isoDate) => {
    if (!isoDate) return '';
    try {
      const date = new Date(isoDate);
      return `${date.getDate().toString().padStart(2, '0')}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getFullYear()}`;
    } catch (e) {
      return isoDate;
    }
  };

  const submitForm = async () => {
    if (!form.nama_lengkap || !form.nomor_ktp || !form.tanggal_lahir || !form.email || !form.nomor_wa) {
      Alert.alert("Validasi", "Harap isi semua field yang wajib diisi");
      return;
    }

    if (!fotoKTP || !fotoSelfie) {
      Alert.alert("Validasi", "Foto KTP dan Foto Selfie wajib diunggah");
      return;
    }

    setIsLoading(true);
    
    try {
      const formData = new FormData();
      
      formData.append('password', passwords);
      formData.append('role', 'nasabah');
      formData.append('nomor_login', phoneNumber);
      
      const finalForm = { ...form };
      if (!finalForm.nomor_hp) {
        finalForm.nomor_hp = finalForm.nomor_wa;
      }
      
      Object.keys(finalForm).forEach(key => {
        if (finalForm[key] !== '' && finalForm[key] !== null && finalForm[key] !== undefined) {
          formData.append(key, finalForm[key].toString());
        }
      });
      
      const idMember = generateIdMember();
      formData.append('id_member', idMember);
      
      const currentDate = new Date().toISOString().split('T')[0];
      formData.append('tanggal_pengajuan', currentDate);
      
      if (fotoKTP) {
        formData.append('foto_ktp', {
          uri: fotoKTP.uri,
          type: fotoKTP.type || 'image/jpeg',
          name: fotoKTP.fileName || 'ktp.jpg'
        });
      }
      
      if (fotoSelfie) {
        formData.append('foto_selfie', {
          uri: fotoSelfie.uri,
          type: fotoSelfie.type || 'image/jpeg',
          name: fotoSelfie.fileName || 'selfie.jpg'
        });
      }
      
      if (kartuPegawai) {
        formData.append('kartu_pegawai', {
          uri: kartuPegawai.uri,
          type: kartuPegawai.type || 'image/jpeg',
          name: kartuPegawai.fileName || 'kartu_pegawai.jpg'
        });
      }
      
      const response = await axios.post(`${API_URL}/api/nasabah`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      console.log('Response:', response.data);
      
      try {
        await axios.post(`${API_URL_WA}/sendMessage`, {
          remoteJid: "6289518002012@s.whatsapp.net",
          text: `*PEMBERITAHUAN PENDAFTARAN NASABAH BARU*\n\nAda pendaftar nasabah baru di Berkaniaga App:\n\nNama: ${form.nama_lengkap}\nNIK: ${form.nomor_ktp}\nNo. HP: ${form.nomor_wa}\n\nSilahkan cek di portal admin Berkaniaga untuk detail lebih lanjut.\n\nTerimakasih.`
        });
      } catch (waError) {
        console.error('Error sending WhatsApp notification:', waError);
      }
      
      Alert.alert(
        "Pendaftaran Berhasil",
        `Akun nasabah Anda berhasil dibuat!`,
        [{ 
          text: "OK", 
          onPress: async () => {
            await AsyncStorage.setItem('@phone', phoneNumber);
            navigation.push('VerifPageCust', { 
              nomorLogin: form.nomor_wa 
            });
          }
        }]
      );
      
    } catch (error) {
      console.error('Error submitting form:', error);
      let errorMessage = 'Terjadi kesalahan saat mendaftar';
      
      if (error.response) {
        console.error('Server error:', error.response.data);
        errorMessage = error.response.data.error || errorMessage;
      } else if (error.request) {
        console.error('No response from server:', error.request);
        errorMessage = 'Tidak ada respons dari server';
      }
      
      Alert.alert("Pendaftaran Gagal", errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const renderInputField = (key) => {
    if (key === 'tanggal_lahir') {
      return (
        <View key={key} style={styles.inputContainer}>
          <Text style={styles.label}>{fieldLabels[key]}</Text>
          <TouchableOpacity 
            style={styles.dateInput} 
            onPress={() => setShowDatePicker(true)}
          >
            <Text style={{ fontSize: 16, color: form.tanggal_lahir ? '#000' : '#aaa' }}>
              {form.tanggal_lahir ? formatDisplayDate(form.tanggal_lahir) : 'Pilih Tanggal Lahir'}
            </Text>
          </TouchableOpacity>
          <DatePicker
            modal
            open={showDatePicker}
            date={date}
            mode="date"
            onConfirm={(date) => onDateChange(date)}
            onCancel={() => setShowDatePicker(false)}
            maximumDate={new Date()}
            title="Pilih Tanggal Lahir"
            confirmText="Konfirmasi"
            cancelText="Batal"
          />
        </View>
      );
    }

    if (key === 'jenis_kelamin') {
      return (
        <View key={key} style={styles.inputContainer}>
          <Text style={styles.label}>{fieldLabels[key]}</Text>
          <RadioButton.Group 
            onValueChange={value => setForm({ ...form, jenis_kelamin: value })} 
            value={form.jenis_kelamin}
          >
            <View style={styles.radioGroup}>
              <View style={styles.radioButton}>
                <RadioButton value="L" color="#20B2AA" />
                <Text>Laki-laki</Text>
              </View>
              <View style={styles.radioButton}>
                <RadioButton value="P" color="#20B2AA" />
                <Text>Perempuan</Text>
              </View>
            </View>
          </RadioButton.Group>
        </View>
      );
    }

    const isDomisiliField = domisiliFields.includes(key);
    const isDisabled = form.domisili_sesuai_ktp && isDomisiliField;
    const isKTPField = addressFields.includes(key);

    return (
      <View key={key} style={styles.inputContainer}>
        <Text style={styles.label}>{fieldLabels[key]}</Text>
        <TextInput
          style={[styles.input, isDisabled && styles.disabledInput]}
          placeholder={`Isi ${fieldLabels[key]}`}
          value={form[key].toString()}
          onChangeText={(text) => {
            if (isKTPField) {
              handleKTPAddressChange(key, text);
            } else {
              setForm({ ...form, [key]: text });
            }
          }}
          keyboardType={numericFields.includes(key) ? 'numeric' : 'default'}
          multiline={key === 'alamat_lengkap_ktp' || key === 'alamat_kantor'}
          numberOfLines={key === 'alamat_lengkap_ktp' || key === 'alamat_kantor' ? 3 : 1}
          editable={!isDisabled}
        />
      </View>
    );
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
        <Icon name="arrow-back" size={24} color="black" />
      </TouchableOpacity>

      <Text style={styles.title}>Daftar Akun Nasabah</Text>
      <Text style={styles.subtitle}>Silakan Isi Data Berikut</Text>

      {/* Data Wajib */}
      <Text style={styles.sectionTitle}>Data Wajib</Text>
      {requiredFields.map(key => renderInputField(key))}

      {/* Data Personal */}
      <Text style={styles.sectionTitle}>Data Personal</Text>
      {personalFields.map(key => renderInputField(key))}

      {/* Alamat KTP */}
      <Text style={styles.sectionTitle}>Alamat KTP</Text>
      {addressFields.map(key => renderInputField(key))}

      {/* Toggle Domisili */}
      <View style={styles.switchContainer}>
        <Text style={styles.switchLabel}>Domisili Sesuai KTP</Text>
        <Switch 
          value={form.domisili_sesuai_ktp} 
          onValueChange={handleDomisiliToggle} 
          color="#20B2AA"
        />
      </View>

      {/* Alamat Domisili */}
      <Text style={[styles.sectionTitle, form.domisili_sesuai_ktp && styles.disabledSection]}>
        Alamat Domisili {form.domisili_sesuai_ktp && '(Otomatis dari KTP)'}
      </Text>
      {domisiliFields.map(key => renderInputField(key))}

      {/* Data Pekerjaan */}
      <Text style={styles.sectionTitle}>Data Pekerjaan</Text>
      {workFields.map(key => renderInputField(key))}

      {/* Toggle Cicilan */}
      <View style={styles.switchContainer}>
        <Text style={styles.switchLabel}>Memiliki Cicilan Lain</Text>
        <Switch 
          value={form.memiliki_cicilan_lain} 
          onValueChange={() => setForm({ ...form, memiliki_cicilan_lain: !form.memiliki_cicilan_lain })} 
          color="#20B2AA"
        />
      </View>

      {/* Data Cicilan */}
      {form.memiliki_cicilan_lain && (
        <>
          <Text style={styles.sectionTitle}>Data Cicilan</Text>
          {cicilanFields.map(key => renderInputField(key))}
        </>
      )}

      {/* Informasi Tambahan */}
      <Text style={styles.sectionTitle}>Informasi Tambahan</Text>
      {renderInputField('tahu_berka_dari')}

      {/* Upload Dokumen */}
      <Text style={styles.sectionTitle}>Unggah Dokumen</Text>
      
      <View style={styles.requiredPhotoSection}>
        <Text style={styles.requiredLabel}>* Dokumen wajib</Text>
        
        <TouchableOpacity 
          style={[styles.uploadContainer, !fotoKTP && styles.uploadRequired]} 
          onPress={() => handleImagePick(setFotoKTP)}
        >
          {fotoKTP ? (
            <Image source={{ uri: fotoKTP.uri }} style={styles.previewImage} />
          ) : (
            <>
              <Icon name="image" size={50} color="#20B2AA" />
              <Text style={styles.uploadText}>Unggah Foto KTP</Text>
              <Text style={styles.requiredText}>*Wajib</Text>
            </>
          )}
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.uploadContainer, !fotoSelfie && styles.uploadRequired]} 
          onPress={() => handleImagePick(setFotoSelfie)}
        >
          {fotoSelfie ? (
            <Image source={{ uri: fotoSelfie.uri }} style={styles.previewImage} />
          ) : (
            <>
              <Icon name="image" size={50} color="#20B2AA" />
              <Text style={styles.uploadText}>Unggah Foto Selfie</Text>
              <Text style={styles.requiredText}>*Wajib</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
      
      <TouchableOpacity 
        style={styles.uploadContainer} 
        onPress={() => handleImagePick(setKartuPegawai)}
      >
        {kartuPegawai ? (
          <Image source={{ uri: kartuPegawai.uri }} style={styles.previewImage} />
        ) : (
          <>
            <Icon name="image" size={50} color="#20B2AA" />
            <Text style={styles.uploadText}>Unggah Kartu Pegawai</Text>
            <Text style={styles.optionalText}>(Opsional)</Text>
          </>
        )}
      </TouchableOpacity>

      <Button 
        mode="contained" 
        style={styles.continueButton} 
        onPress={submitForm}
        loading={isLoading}
        disabled={isLoading}
      >
        {isLoading ? 'Memproses...' : 'Lanjutkan'}
      </Button>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: 'white', 
    padding: 20 
  },
  backButton: { 
    position: 'absolute', 
    top: 10,  
    padding: 10, 
    borderRadius: 50, 
    backgroundColor: '#F5F5F5', 
    zIndex: 10 
  },
  title: { 
    fontSize: 22, 
    fontWeight: 'bold', 
    textAlign: 'center', 
    marginTop: 7 
  },
  subtitle: { 
    fontSize: 14, 
    color: 'gray', 
    textAlign: 'center', 
    marginTop: 10, 
    marginBottom: 20 
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 15,
    marginBottom: 10,
    color: '#20B2AA'
  },
  disabledSection: {
    color: '#999',
    fontStyle: 'italic'
  },
  inputContainer: { 
    marginBottom: 20 
  },
  label: { 
    fontSize: 14, 
    fontWeight: 'bold', 
    color: 'black', 
    marginBottom: 5 
  },
  input: { 
    minHeight: 50, 
    borderWidth: 1, 
    borderColor: '#E0E0E0', 
    borderRadius: 8, 
    paddingHorizontal: 10, 
    fontSize: 16,
    color: 'black',
    textAlignVertical: 'top',
    paddingTop: 15
  },
  disabledInput: {
    backgroundColor: '#f5f5f5',
    color: '#999'
  },
  dateInput: {
    height: 50,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 8,
    paddingHorizontal: 10,
    justifyContent: 'center'
  },
  switchContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    marginBottom: 20,
    paddingVertical: 10
  },
  switchLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333'
  },
  radioGroup: {
    flexDirection: 'row',
    marginTop: 5
  },
  radioButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20
  },
  requiredPhotoSection: {
    marginBottom: 10
  },
  requiredLabel: {
    color: 'red',
    marginBottom: 5,
    fontSize: 12
  },
  uploadContainer: { 
    borderWidth: 1, 
    borderColor: '#20B2AA', 
    borderStyle: 'dashed', 
    padding: 20, 
    alignItems: 'center', 
    borderRadius: 10, 
    marginBottom: 20 
  },
  uploadRequired: {
    borderColor: '#ff6b6b',
    backgroundColor: 'rgba(255, 107, 107, 0.05)'
  },
  uploadText: {
    marginTop: 5,
    fontSize: 15
  },
  requiredText: {
    color: 'red',
    marginTop: 3,
    fontSize: 12
  },
  optionalText: {
    color: 'gray',
    marginTop: 3,
    fontSize: 12,
    fontStyle: 'italic'
  },
  previewImage: { 
    width: 150, 
    height: 150,
    borderRadius: 5 
  },
  continueButton: { 
    width: '100%', 
    backgroundColor: '#20B2AA', 
    borderRadius: 10, 
    paddingVertical: 10, 
    marginBottom: 30 
  }
});

export default RegisterCust;