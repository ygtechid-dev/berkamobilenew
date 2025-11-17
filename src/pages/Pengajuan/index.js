import React, { useState, useCallback, useEffect } from 'react';
import { View, ScrollView, TouchableOpacity, StyleSheet, TextInput, ActivityIndicator, Modal } from 'react-native';
import { Text, Button, Card } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Slider from '@react-native-community/slider';
import axios from 'axios';
import { API_URL, API_URL_WA } from '../../context/APIUrl';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';

const Pengajuan = ({ navigation }) => {
  const [bulan, setBulan] = useState(3);
  const [hargaBarang, setHargaBarang] = useState(5000000);
  const [uangMuka, setUangMuka] = useState(1000000);
  const [namaBarang, setNamaBarang] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [userData, setUserData] = useState({});
  const [error, setError] = useState(null);
  const [tanggalJatuhTempo, setTanggalJatuhTempo] = useState(10); // Default tanggal 10
  const [modalVisible, setModalVisible] = useState(false);
  
  // Tabel margin profit berdasarkan tenor
  const marginProfitTable = [
    { tenor: 3, margin: 9 },
    { tenor: 6, margin: 15 },
    { tenor: 9, margin: 20 },
    { tenor: 12, margin: 25 },
    { tenor: 18, margin: 32 },
    { tenor: 24, margin: 38 }
  ];

  // Fungsi untuk mendapatkan margin profit berdasarkan tenor
  const getMarginProfit = (tenorValue) => {
    const entry = marginProfitTable.find(item => item.tenor === tenorValue);
    return entry ? entry.margin : 9; // Default ke 9% jika tidak ditemukan
  };

  // Perhitungan harga jual berdasarkan margin profit
  const calculateHargaJual = () => {
    const marginProfit = getMarginProfit(bulan);
    return (hargaBarang * (100 + marginProfit) / 100) + 250000;
  };

  // Perhitungan cicilan per bulan dengan rumus baru
  const calculateCicilanPerBulan = () => {
    const hargaJual = calculateHargaJual();
    return (hargaJual - uangMuka) / bulan;
  };

  // Diperoleh dari tabel margin profit
  const marginProfit = getMarginProfit(bulan);

  // Hitung harga jual dan cicilan per bulan
  const hargaJual = calculateHargaJual();
  const cicilanPerBulan = calculateCicilanPerBulan();

  // Format angka ke format Rupiah
  const formatRupiah = (value) => {
    return `Rp${Math.round(Number(value)).toLocaleString('id-ID')}`;
  };
  
  // Parse teks format Rupiah menjadi angka
  const parseRupiah = (text) => {
    return Number(text.replace(/[^0-9]/g, '')) || 0;
  };
  
  // Handle perubahan harga barang
  const handleHargaBarangChange = (text) => {
    const numericValue = parseRupiah(text);
    setHargaBarang(numericValue);
  };
  
  // Handle perubahan uang muka
  const handleUangMukaChange = (text) => {
    const numericValue = parseRupiah(text);
    setUangMuka(numericValue);
  };
  
  // Fungsi untuk mengambil data pengguna
  const getDataUser = async () => {
    setInitialLoading(true);
    try {
      // Ambil data user dari AsyncStorage
      const user = await AsyncStorage.getItem('@user_data');
      const usrs = JSON.parse(user);
      
      // Ambil data pengguna dari API
      const response = await axios.get(`${API_URL}/api/nasabah/${usrs.id}`);
      console.log('Data penggunasss:', response.data.data);
      
      setUserData(response.data.data);
    } catch (error) {
      console.error('Error mengambil data pengguna:', error.response?.data || error.message);
      setError('Gagal memuat data pengguna. Silakan coba lagi.');
    } finally {
      setInitialLoading(false);
    }
  };
  
  // Fungsi untuk membuat pengajuan cicilan baru - UPDATED
const submitApplication = async () => {
    console.log('Submitting pengajuan...');
    
    if (!userData.id) {
      setError('Data pengguna tidak lengkap. Silakan login kembali.');
      return;
    }
    
    // Validasi input
    if (!namaBarang.trim()) {
      setError('Nama barang harus diisi');
      return;
    }
    
    if (hargaBarang <= 0) {
      setError('Harga barang harus lebih dari 0');
      return;
    }
    
    if (uangMuka <= 0) {
      setError('Uang muka harus lebih dari 0');
      return;
    }
    
    if (uangMuka >= hargaJual) {
      setError('Uang muka tidak boleh lebih dari atau sama dengan harga jual');
      return;
    }
    
    // Validasi tanggal jatuh tempo
    if (tanggalJatuhTempo < 1 || tanggalJatuhTempo > 30) {
      setError('Tanggal jatuh tempo harus antara 1-30');
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      const payload = {
        user_id: userData.id,
        nama_barang: namaBarang.trim(),
        total_harga: hargaBarang,
        harga_jual: hargaJual,
        // Hapus margin_profit dari payload utama
        durasi_cicilan: bulan,
        uang_muka: uangMuka,
        cicilan_per_bulan: cicilanPerBulan,
        tanggal_jatuhtempo: tanggalJatuhTempo
      };
      
      console.log('Submitting application payload:', payload);
      console.log('Margin profit details (for reference):', {
        bulan: bulan,
        hargaBarang: hargaBarang,
        hargaJual: hargaJual
      });
      
      // Submit ke endpoint pengajuan baru
      const response = await axios.post(`${API_URL}/api/pengajuan`, payload);
      
      if (response.data.status === 'success') {
        const applicationData = response.data.data;
        
        // Format currency untuk WhatsApp
        const formatToRupiah = (amount) => {
          return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
          }).format(amount);
        };
        
        // Kirim notifikasi WhatsApp secara asynchronous untuk kecepatan
        // Jangan await, biarkan berjalan di background
        Promise.all([
          // Notifikasi ke admin
          axios.post(`${API_URL_WA}/sendMessage`, {
            // remoteJid: "6289518002012@s.whatsapp.net", // Admin WhatsApp number
            remoteJid: "6285885877910@s.whatsapp.net", // test WhatsApp number
            text: `*PENGAJUAN CICILAN BARU*\n\n` +
                  `ID Project: ${applicationData.kode_project}\n` +
                  `ID Nasabah: ${userData.id}\n` +
                  `Nama: ${userData.nama_lengkap}\n` +
                  `Barang: ${namaBarang}\n` +
                  `Harga: ${formatToRupiah(hargaBarang)}\n` +
                  `Harga Jual: ${formatToRupiah(hargaJual)}\n` +
                  `DP: ${formatToRupiah(uangMuka)}\n` +
                  `Cicilan/bulan: ${formatToRupiah(cicilanPerBulan)}\n` +
                  `Tenor: ${bulan} bulan\n` +
                  `Tanggal Jatuh Tempo: ${tanggalJatuhTempo} (setiap bulan)\n\n` +
                  `Project telah dibuat dan siap untuk funding dari investor.\n` +
                  `Status: ${applicationData.status}`
          }),
          
          // Notifikasi ke nasabah (jika ada nomor WA)
          userData.nomor_wa ? axios.post(`${API_URL_WA}/sendMessage`, {
            remoteJid: `${userData.nomor_wa.startsWith('0') ? '62' + userData.nomor_wa.substring(1) : userData.nomor_wa}@s.whatsapp.net`,
            text: `*KONFIRMASI PENGAJUAN CICILAN*\n\n` +
                  `Halo ${userData.nama_lengkap},\n\n` +
                  `Pengajuan cicilan Anda telah berhasil dibuat dengan detail:\n\n` +
                  `Kode Project: ${applicationData.kode_project}\n` +
                  `Barang: ${namaBarang}\n` +
                  `Harga: ${formatToRupiah(hargaBarang)}\n` +
                  `DP: ${formatToRupiah(uangMuka)}\n` +
                  `Cicilan/bulan: ${formatToRupiah(cicilanPerBulan)}\n` +
                  `Tenor: ${bulan} bulan\n\n` +
                  `*Status saat ini: MENUNGGU VERIFIKASI*\n\n` +
                  `Project Anda sekarang sedang dalam proses review, akan kami informasikan jika statusnya sudah disetujui.\n\n` +
                  `Terima kasih atas kepercayaan Anda menggunakan Berkaniaga.`
          }) : Promise.resolve()
        ]).then(() => {
          console.log('WhatsApp notifications sent successfully');
        }).catch((whatsappError) => {
          console.error('Error sending WhatsApp notification:', whatsappError.response?.data || whatsappError.message);
          // Error WhatsApp tidak mengganggu flow utama
        });
        
        // Navigasi ke halaman sukses dengan data project - LANGSUNG tanpa nunggu WA
        navigation.push('PengajuanSuccess', {
          projectData: applicationData,
          userData: userData
        });
        
      } else {
        setError('Terjadi kesalahan saat memproses pengajuan.');
      }
    } catch (error) {
      console.error('Error submitting application:', error.response?.data || error.message);
      
      if (error.response?.data?.error) {
        setError(error.response.data.error);
      } else if (error.response?.data?.message) {
        setError(error.response.data.message);
      } else {
        setError('Terjadi kesalahan saat memproses pengajuan. Silakan coba lagi.');
      }
    } finally {
      setLoading(false);
    }
  };
  


  // Memuat data saat komponen mendapat fokus
  useFocusEffect(
    useCallback(() => {
      getDataUser();
      return () => {
        // Cleanup jika diperlukan
      };
    }, [])
  );
  
  // Render grid tanggal untuk modal pemilihan tanggal jatuh tempo
  const renderDateGrid = () => {
    const dates = [];
    for (let i = 1; i <= 30; i++) {
      dates.push(i);
    }
    
    const rows = [];
    for (let i = 0; i < 5; i++) {
      const startIdx = i * 6;
      const endIdx = Math.min(startIdx + 6, dates.length);
      const rowDates = dates.slice(startIdx, endIdx);
      
      rows.push(
        <View key={`row-${i}`} style={styles.dateRow}>
          {rowDates.map(date => (
            <TouchableOpacity
              key={date}
              style={[
                styles.dateOption,
                tanggalJatuhTempo === date ? styles.selectedDate : null
              ]}
              onPress={() => {
                setTanggalJatuhTempo(date);
                setModalVisible(false);
              }}
            >
              <Text style={[
                styles.dateText,
                tanggalJatuhTempo === date ? styles.selectedDateText : null
              ]}>
                {date}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      );
    }
    
    return rows;
  };
  
  // Tampilan loading
  if (initialLoading) {
    return (
      <View style={styles.centeredContainer}>
        <ActivityIndicator size="large" color="#20B2AA" />
        <Text style={styles.loadingText}>Memuat data...</Text>
      </View>
    );
  }
  
  // Tampilan error
  if (error && !userData.id) {
    return (
      <View style={styles.centeredContainer}>
        <Icon name="alert-circle-outline" size={60} color="#FF6B6B" />
        <Text style={styles.errorTitle}>Terjadi Kesalahan</Text>
        <Text style={styles.errorText}>{error}</Text>
        <Button 
          mode="contained" 
          style={styles.retryButton}
          onPress={getDataUser}
          labelStyle={styles.buttonText}
        >
          Coba Lagi
        </Button>
      </View>
    );
  }

  // Validasi tombol submit
  const isSubmitDisabled = loading || 
    !namaBarang.trim() || 
    hargaBarang <= 0 || 
    uangMuka <= 0 || 
    uangMuka >= hargaJual ||
    tanggalJatuhTempo < 1 || 
    tanggalJatuhTempo > 30;

  // Tampilan formulir pengajuan
  return (
    <ScrollView style={styles.container}>
      <View style={styles.headerContainer}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="black" />
        </TouchableOpacity>
        <Text style={styles.title}>Pengajuan Cicilan</Text>
        <View style={{width: 24}} />
      </View>
      <Text style={styles.subtitle}>Silahkan isi data berikut dengan benar</Text>
      
      <Text style={styles.label}>Nama Barang</Text>
      <TextInput 
        style={styles.input} 
        placeholder="Masukkan nama barang" 
        value={namaBarang}
        onChangeText={setNamaBarang}
      />
      
      <Text style={styles.label}>Harga Barang</Text>
      <TextInput
        style={styles.input}
        keyboardType="numeric"
        placeholder="Rp0"
        value={formatRupiah(hargaBarang)}
        onChangeText={handleHargaBarangChange}
      />
      
      <Text style={styles.label}>Uang Muka</Text>
      <TextInput
       style={styles.input}
       keyboardType="numeric"
       placeholder="Rp0"
       value={formatRupiah(uangMuka)}
       onChangeText={handleUangMukaChange}
     />
     
     <Text style={styles.label}>Durasi Cicilan</Text>
     <Slider
       style={styles.slider}
       minimumValue={3}
       maximumValue={24}
       step={3}
       value={bulan}
       onValueChange={(value) => {
         // Pastikan value sesuai dengan nilai di tabel
         const validTenors = marginProfitTable.map(item => item.tenor);
         const closestTenor = validTenors.reduce((prev, curr) => {
           return (Math.abs(curr - value) < Math.abs(prev - value) ? curr : prev);
         });
         setBulan(closestTenor);
       }}
       minimumTrackTintColor="#2D9CDB"
       maximumTrackTintColor="#E0E0E0"
     />
     <View style={styles.sliderLabels}>
       <Text>3 Bulan</Text>
       <Text>{bulan} Bulan</Text>
       <Text>24 Bulan</Text>
     </View>
     
     {/* Tambahkan UI untuk Tanggal Jatuh Tempo */}
     <Text style={styles.label}>Tanggal Jatuh Tempo</Text>
     <TouchableOpacity 
       style={styles.dateSelector}
       onPress={() => setModalVisible(true)}
     >
       <Text style={styles.dateSelectorText}>Tanggal {tanggalJatuhTempo} setiap bulan</Text>
       <Icon name="calendar" size={24} color="#2D9CDB" />
     </TouchableOpacity>
     <Text style={styles.dateHelperText}>
       Pilih tanggal pembayaran cicilan yang diinginkan setiap bulannya
     </Text>
     
     {/* Modal untuk pemilihan tanggal jatuh tempo */}
     <Modal
       animationType="slide"
       transparent={true}
       visible={modalVisible}
       onRequestClose={() => setModalVisible(false)}
     >
       <View style={styles.centeredView}>
         <View style={styles.modalView}>
           <View style={styles.modalHeader}>
             <Text style={styles.modalTitle}>Pilih Tanggal Jatuh Tempo</Text>
             <TouchableOpacity onPress={() => setModalVisible(false)}>
               <Icon name="close" size={24} color="#333" />
             </TouchableOpacity>
           </View>
           
           <Text style={styles.modalSubtitle}>
             Tanggal pembayaran cicilan setiap bulannya
           </Text>
           
           <View style={styles.dateGrid}>
             {renderDateGrid()}
           </View>
         </View>
       </View>
     </Modal>
     
     <Card style={styles.simulationCard}>
       <View style={styles.simulationHeader}>
         <Icon name="calculator" size={24} color="#2D9CDB" />
         <Text style={styles.simulationTitle}>Simulasi Pembayaran</Text>
       </View>
       
      
       <View style={styles.simulationItem}>
         <Text style={styles.simulationLabel}>Cicilan per Bulan</Text>
         <Text style={styles.simulationValue}>{formatRupiah(cicilanPerBulan)}</Text>
       </View>
     </Card>
     
     <Card style={styles.infoCard}>
       <View style={styles.infoCardHeader}>
         <Icon name="information-outline" size={24} color="#2D9CDB" />
         <Text style={styles.infoCardTitle}>Alur Pengajuan</Text>
       </View>
       <Text style={styles.infoCardText}>
         • Pengajuan akan dibuat setelah klik Ajukan
       </Text>
       <Text style={styles.infoCardText}>
         • Berkaniaga akan melakukan proses review 1-3 Hari Kerja
       </Text>
       <Text style={styles.infoCardText}>
         • Cicilan dimulai setelah proses akad
       </Text>
       <Text style={styles.infoCardText}>
         • Anda akan mendapat notifikasi WhatsApp untuk setiap update status
       </Text>
     </Card>
     
    
     
     {error && <Text style={styles.errorMessage}>{error}</Text>}
     
     <Button 
       mode="contained" 
       style={[styles.submitButton, isSubmitDisabled ? styles.disabledButton : null]} 
       loading={loading}
       disabled={isSubmitDisabled}
       onPress={submitApplication}
       labelStyle={styles.buttonText}
     >
       {loading ? 'Memproses...' : 'Ajukan'}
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
 centeredContainer: {
   flex: 1,
   backgroundColor: 'white',
   justifyContent: 'center',
   alignItems: 'center',
   padding: 20
 },
 headerContainer: { 
   flexDirection: 'row', 
   alignItems: 'center', 
   marginBottom: 20, 
   justifyContent: 'space-between' 
 },
 title: { 
   fontSize: 20, 
   fontWeight: 'bold', 
   marginLeft: 10 
 },
 subtitle: { 
   color: 'gray', 
   marginBottom: 20, 
   textAlign: 'center' 
 },
 label: { 
   fontSize: 16, 
   color: '#4F4F4F', 
   marginTop: 10 
 },
 input: { 
   borderBottomWidth: 1, 
   borderBottomColor: '#2D9CDB', 
   fontSize: 18, 
   color: 'black', 
   paddingBottom: 5, 
   marginBottom: 15 
 },
 centeredText: { 
   textAlign: 'center',
   fontWeight: 'bold'
 },
 slider: { 
   width: '100%', 
   height: 40 
 },
 sliderLabels: { 
   flexDirection: 'row', 
   justifyContent: 'space-between', 
   marginBottom: 20 
 },
 infoText: { 
   textAlign: 'center', 
   color: 'gray', 
   marginTop: 20 
 },
 submitButton: { 
   marginTop: 30, 
   backgroundColor: '#20B2AA', 
   padding: 10, 
   borderRadius: 10,
   marginBottom: 20
 },
 disabledButton: {
   backgroundColor: '#CCCCCC'
 },
 // Style untuk text pada tombol (warna putih)
 buttonText: {
   color: 'white'
 },
 infoCard: {
   marginTop: 20,
   padding: 15,
   backgroundColor: '#F2F9FC',
   borderRadius: 10,
   borderLeftWidth: 3,
   borderLeftColor: '#2D9CDB'
 },
 infoCardHeader: {
   flexDirection: 'row',
   alignItems: 'center',
   marginBottom: 10
 },
 infoCardTitle: {
   fontSize: 16,
   fontWeight: 'bold',
   color: '#2D9CDB',
   marginLeft: 8
 },
 infoCardText: {
   color: '#4F4F4F',
   fontSize: 14,
   marginBottom: 5
 },
 loadingText: {
   marginTop: 10,
   color: '#20B2AA',
   fontSize: 16
 },
 errorTitle: {
   marginTop: 10,
   fontSize: 18,
   fontWeight: 'bold',
   color: '#333'
 },
 errorText: {
   marginTop: 5,
   color: '#666',
   textAlign: 'center',
   marginBottom: 20
 },
 errorMessage: {
   color: '#FF6B6B',
   textAlign: 'center',
   marginTop: 10
 },
 retryButton: {
   backgroundColor: '#20B2AA',
   paddingHorizontal: 30
 },
 // Simulation card styles
 simulationCard: {
   marginTop: 20,
   padding: 15,
   backgroundColor: '#F2FFFC',
   borderRadius: 10,
   borderLeftWidth: 3,
   borderLeftColor: '#20B2AA'
 },
 simulationHeader: {
   flexDirection: 'row',
   alignItems: 'center',
   marginBottom: 15
 },
 simulationTitle: {
   fontSize: 16,
   fontWeight: 'bold',
   color: '#20B2AA',
   marginLeft: 8
 },
 simulationItem: {
   flexDirection: 'row',
   justifyContent: 'space-between',
   marginBottom: 10,
   paddingBottom: 10,
   borderBottomWidth: 1,
   borderBottomColor: '#E0E0E0'
 },
 simulationLabel: {
   fontSize: 14,
   color: '#4F4F4F'
 },
 simulationValue: {
   fontSize: 14,
   fontWeight: 'bold',
   color: '#20B2AA'
 },
 // Style untuk UI Tanggal Jatuh Tempo
 dateSelector: {
   flexDirection: 'row',
   justifyContent: 'space-between',
   alignItems: 'center',
   borderBottomWidth: 1,
   borderBottomColor: '#2D9CDB',
   paddingVertical: 8,
   marginBottom: 5
 },
 dateSelectorText: {
   fontSize: 16,
   color: '#333'
 },
 dateHelperText: {
   fontSize: 12,
   color: 'gray',
   marginBottom: 15
 },
 // Modal styles
 centeredView: {
   flex: 1,
   justifyContent: 'center',
   alignItems: 'center',
   backgroundColor: 'rgba(0, 0, 0, 0.5)'
 },
 modalView: {
   width: '90%',
   backgroundColor: 'white',
   borderRadius: 20,
   padding: 20,
   shadowColor: '#000',
   shadowOffset: {
     width: 0,
     height: 2
   },
   shadowOpacity: 0.25,
   shadowRadius: 4,
   elevation: 5
 },
 modalHeader: {
   flexDirection: 'row',
   justifyContent: 'space-between',
   alignItems: 'center',
   marginBottom: 10
 },
 modalTitle: {
   fontSize: 18,
   fontWeight: 'bold',
   color: '#333'
 },
 modalSubtitle: {
   fontSize: 14,
   color: 'gray',
   marginBottom: 20
 },
 dateGrid: {
   marginBottom: 10
 },
 dateRow: {
   flexDirection: 'row',
   justifyContent: 'space-between',
   flexWrap: 'wrap',
   marginBottom: 10
 },
 dateOption: {
   width: 40,
   height: 40,
   borderRadius: 20,
   backgroundColor: '#F2F2F2',
   justifyContent: 'center',
   alignItems: 'center',
   marginHorizontal: 5
 },
 selectedDate: {
   backgroundColor: '#2D9CDB'
 },
 dateText: {
   fontSize: 16,
   color: '#333'
 },
 selectedDateText: {
   color: 'white',
   fontWeight: 'bold'
 }
});

export default Pengajuan;