import React, { useState, useCallback } from 'react';
import { View, ScrollView, Image, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, BackHandler } from 'react-native';
import { Text, Card, Button, Modal } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Logo from '../../assets/berkasmall.png';
import Slider from '@react-native-community/slider';
import { TextInput } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { API_URL } from '../../context/APIUrl';
import { useFocusEffect } from '@react-navigation/native';

const HomeCust = ({ navigation }) => {
  const [bulan, setBulan] = useState(3);
  const [hargaBarang, setHargaBarang] = useState(5000000);
  const [uangMuka, setUangMuka] = useState(1000000);
  const [userData, setUserData] = useState({});
  const [loading, setLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [cicilanData, setCicilanData] = useState({
    totalRemaining: 0,
    nextPayment: null,
    totalPaid: 0,
    completionPercentage: 0,
    activeInstallments: 0,
    recentPayments: []
  });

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

  const handleBackPress = () => {
    Alert.alert(
      'Keluar Aplikasi',
      'Apakah Anda yakin ingin keluar dari aplikasi?',
      [
        {
          text: 'Tidak',
          onPress: () => null,
          style: 'cancel'
        },
        {
          text: 'Ya',
          onPress: () => BackHandler.exitApp()
        }
      ],
      { cancelable: false }
    );
    return true; // Mengembalikan true agar BackHandler tidak melakukan tindakan default
  };

  // Menggunakan useFocusEffect untuk menambahkan BackHandler saat layar fokus
  useFocusEffect(
    useCallback(() => {
      // Tambahkan event listener untuk BackHandler
      BackHandler.addEventListener('hardwareBackPress', handleBackPress);

      // Bersihkan event listener saat layar tidak fokus
      return () => {
        BackHandler.removeEventListener('hardwareBackPress', handleBackPress);
      };
    }, [])
  );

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
  
  // Format tanggal
  const formatDate = (dateString) => {
    if (!dateString) return "-";
    
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleString('id-ID', { month: 'long' });
    
    return `${day} ${month}`;
  };
  
  // Fungsi untuk mengambil data dashboard cicilan - UPDATED
  const fetchInstallmentDashboard = async (userId) => {
    try {
      console.log('Fetching dashboard data for user:', userId);
      // Updated URL sesuai dengan endpoint baru
      const response = await axios.get(`${API_URL}/api/nasabah/${userId}/installment-dashboard`);
      
      console.log('Dashboard response:', response.data);
      
      if (response.data.status === 'success') {
        const dashboardData = response.data.data;
        
        setCicilanData({
          totalRemaining: dashboardData.financial_summary.total_remaining || 0,
          nextPayment: dashboardData.next_payment,
          totalPaid: dashboardData.financial_summary.total_paid || 0,
          completionPercentage: dashboardData.financial_summary.completion_percentage || 0,
          activeInstallments: dashboardData.active_installments || 0,
          recentPayments: dashboardData.recent_payments || []
        });
      }
    } catch (error) {
      console.error('Error fetching installment dashboard:', error.response?.data || error.message);
      // Set default values jika error
      setCicilanData({
        totalRemaining: 0,
        nextPayment: null,
        totalPaid: 0,
        completionPercentage: 0,
        activeInstallments: 0,
        recentPayments: []
      });
    }
  };
  
  // Fungsi untuk mengambil data pengguna - UPDATED
  const getDataUser = async () => {
    setLoading(true);
    
    try {
      const user = await AsyncStorage.getItem('@user_data');
      const usrs = JSON.parse(user);
      console.log('User ID:', usrs.id);
      
      const response = await axios.get(`${API_URL}/api/nasabah/${usrs.id}`);
      console.log('Data pengguna:', response.data.data);
      
      // Simpan data pengguna
      setUserData(response.data.data);
      
      // Periksa status verifikasi - FIXED logic
      if (response.data.data.tanggal_verifikasi !== null) {
        setIsVerifying(false); // Sudah terverifikasi
        
        // Jika user sudah terverifikasi, ambil data cicilan
        if (response.data.data.id) {
          await fetchInstallmentDashboard(response.data.data.id_member);
        }
      } else {
        setIsVerifying(true); // Belum terverifikasi
      }
      
    } catch (error) {
      console.error('Error mengambil data pengguna:', error.response?.data || error.message);
      // Tampilkan pesan error jika diperlukan
    } finally {
      setLoading(false);
    }
  };
  
  // Gunakan useFocusEffect untuk memanggil getDataUser setiap kali layar mendapat fokus
  useFocusEffect(
    useCallback(() => {
      getDataUser();
      return () => {
        // Cleanup jika diperlukan
      };
    }, [])
  );

  // Jika loading
  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2CBCB4" />
        <Text style={styles.loadingText}>Memuat data...</Text>
      </View>
    );
  }
  
  // Tampilan untuk akun yang sedang diverifikasi
  if (isVerifying) {
    return (
      <View style={styles.verifyingContainer}>
        <View style={styles.verifyingHeader}>
          <TouchableOpacity onPress={() =>  {
            AsyncStorage.clear()
            navigation.replace('Login')
          }} style={styles.backButton}>
            <Icon name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.verifyingHeaderText}>Verifikasi Akun</Text>
          <View style={{width: 24}} />
        </View>
        
        <ScrollView style={styles.scrollView}>
          <View style={styles.verifyingContent}>
            <View style={styles.iconContainer}>
              <Icon name="account-clock" size={80} color="#2CBCB4" />
            </View>
            
            <Text style={styles.verifyingTitle}>Akun Sedang Diverifikasi</Text>
            <Text style={styles.verifyingDescription}>
              Terima kasih telah mendaftar di Berkaniaga. Tim kami sedang memverifikasi
              data Anda. Proses ini umumnya membutuhkan waktu 1-2 hari kerja.
            </Text>
            
            <Card style={styles.verifyingCard}>
              <View style={styles.verifyingCardRow}>
                <Icon name="account" size={24} color="#2CBCB4" />
                <View style={styles.verifyingCardInfo}>
                  <Text style={styles.verifyingCardTitle}>Informasi Akun</Text>
                  <Text style={styles.verifyingCardValue}>{userData.nama_lengkap || 'Memuat...'}</Text>
                </View>
              </View>
              
              <View style={styles.verifyingDivider} />
              
              <View style={styles.verifyingCardRow}>
                <Icon name="phone" size={24} color="#2CBCB4" />
                <View style={styles.verifyingCardInfo}>
                  <Text style={styles.verifyingCardTitle}>Nomor Telepon</Text>
                  <Text style={styles.verifyingCardValue}>{userData.nomor_wa || 'Memuat...'}</Text>
                </View>
              </View>
              
              <View style={styles.verifyingDivider} />
              
              <View style={styles.verifyingCardRow}>
                <Icon name="email" size={24} color="#2CBCB4" />
                <View style={styles.verifyingCardInfo}>
                  <Text style={styles.verifyingCardTitle}>Email</Text>
                  <Text style={styles.verifyingCardValue}>{userData.email || 'Memuat...'}</Text>
                </View>
              </View>
            </Card>
            
            <View style={styles.verifyingStepsContainer}>
              <Text style={styles.verifyingStepsTitle}>Langkah Verifikasi:</Text>
              
              <View style={styles.verifyingStep}>
                <View style={styles.verifyingStepBullet}>
                  <Text style={styles.verifyingStepBulletText}>1</Text>
                </View>
                <Text style={styles.verifyingStepText}>
                  Penyesuaian data dengan dokumen identitas
                </Text>
              </View>
              
              <View style={styles.verifyingStep}>
                <View style={styles.verifyingStepBullet}>
                  <Text style={styles.verifyingStepBulletText}>2</Text>
                </View>
                <Text style={styles.verifyingStepText}>
                  Verifikasi informasi kontak
                </Text>
              </View>
              
              <View style={styles.verifyingStep}>
                <View style={styles.verifyingStepBullet}>
                  <Text style={styles.verifyingStepBulletText}>3</Text>
                </View>
                <Text style={styles.verifyingStepText}>
                  Pengecekan kesesuaian dan kelayakan
                </Text>
              </View>
            </View>
            
            <Text style={styles.verifyingNote}>
              Kami akan memberitahu Anda melalui WhatsApp ketika akun Anda telah diverifikasi.
              Terima kasih atas kesabaran Anda.
            </Text>
            
            <Button 
              mode="contained" 
              style={styles.refreshButton}
              onPress={getDataUser}
            >
              Periksa Status Lagi
            </Button>
            
            <Button 
              mode="outlined" 
              style={styles.contactButton}
              onPress={() => {/* Tambahkan fungsi untuk menghubungi dukungan */}}
            >
              Hubungi Dukungan
            </Button>
          </View>
        </ScrollView>
      </View>
    );
  }

  // Diperoleh dari tabel margin profit
  const marginProfit = getMarginProfit(bulan);

  // Hitung harga jual dan cicilan per bulan
  const hargaJual = calculateHargaJual();
  const cicilanPerBulan = calculateCicilanPerBulan();

  // Tampilan utama jika user sudah terverifikasi
  return (
    <ScrollView style={styles.container}>
      <View style={styles.headerContainer}>
        <View>
          <Image source={Logo} style={styles.logo} />
          <Text style={styles.greeting}>Assalamu'alaikum</Text>
          <Text style={styles.subGreeting}>Selamat Datang Kembali, {userData.nama_lengkap || ''}</Text>
        </View>
        <TouchableOpacity
          style={styles.settingsButton}
          onPress={() => {
            AsyncStorage.clear()
            navigation.push('Login')
          }}
        >
          <Icon name="logout" size={20} color="black" />
        </TouchableOpacity>
      </View>
      
      {/* Status Banner jika belum terverifikasi */}
      {isVerifying && (
        <Card style={styles.verificationBanner}>
          <View style={styles.bannerContent}>
            <Icon name="account-clock" size={24} color="#FF8C00" />
            <View style={styles.bannerTextContainer}>
              <Text style={styles.bannerTitle}>Akun Sedang Diverifikasi</Text>
              <Text style={styles.bannerSubtitle}>
                Proses verifikasi membutuhkan 1-2 hari kerja. Beberapa fitur terbatas hingga verifikasi selesai.
              </Text>
            </View>
          </View>
          <Button 
            mode="outlined" 
            style={styles.checkStatusButton}
            onPress={getDataUser}
            compact
          >
            Periksa Status
          </Button>
        </Card>
      )}
      
      {/* Enhanced Dashboard Cards */}
      <View style={styles.cardRow}>
        <Card style={[styles.card, styles.greenCard, isVerifying && styles.disabledDashboard]}>
          <Icon name="wallet" size={24} color={isVerifying ? "#ccc" : "white"} />
          <Text style={[styles.cardText, isVerifying && styles.disabledCardText]}>Sisa Cicilan</Text>
          <Text style={[styles.cardValue, isVerifying && styles.disabledCardText]}>
            {isVerifying ? "Rp-" : formatRupiah(cicilanData.totalRemaining)}
          </Text>
        </Card>
        <Card style={[styles.card, styles.redCard, isVerifying && styles.disabledDashboard]}>
          <Icon name="calendar" size={24} color={isVerifying ? "#ccc" : "white"} />
          <Text style={[styles.cardText, isVerifying && styles.disabledCardText]}>Tagihan Selanjutnya</Text>
          <Text style={[styles.cardValue, isVerifying && styles.disabledCardText]}>
            {isVerifying ? "-" : (cicilanData.nextPayment ? formatDate(cicilanData.nextPayment.due_date) : "-")}
          </Text>
        </Card>
      </View>

      {/* Additional Dashboard Info */}
      {!isVerifying && cicilanData.activeInstallments > 0 && (
        <View style={styles.cardRow}>
          <Card style={[styles.card, styles.blueCard]}>
            <Icon name="chart-line" size={24} color="white" />
            <Text style={styles.cardText}>Progress Cicilan</Text>
            <Text style={styles.cardValue}>{cicilanData.completionPercentage}%</Text>
          </Card>
          <Card style={[styles.card, styles.orangeCard]}>
            <Icon name="file-document" size={24} color="white" />
            <Text style={styles.cardText}>Cicilan Aktif</Text>
            <Text style={styles.cardValue}>{cicilanData.activeInstallments}</Text>
          </Card>
        </View>
      )}

      {/* Next Payment Detail */}
      {!isVerifying && cicilanData.nextPayment && (
        <Card style={styles.nextPaymentCard}>
          <View style={styles.nextPaymentHeader}>
            <Icon name="alarm" size={20} color="#EC537F" />
            <Text style={styles.nextPaymentTitle}>Detail Pembayaran Berikutnya</Text>
          </View>
          
          <View style={styles.nextPaymentRow}>
            <Text style={styles.nextPaymentLabel}>Proyek:</Text>
            <Text style={styles.nextPaymentValue}>{cicilanData.nextPayment.project_name}</Text>
          </View>
          
          <View style={styles.nextPaymentRow}>
            <Text style={styles.nextPaymentLabel}>Kode Proyek:</Text>
            <Text style={styles.nextPaymentValue}>{cicilanData.nextPayment.project_code}</Text>
          </View>
          
          <View style={styles.nextPaymentRow}>
            <Text style={styles.nextPaymentLabel}>Jumlah:</Text>
            <Text style={styles.nextPaymentValue}>{formatRupiah(cicilanData.nextPayment.amount)}</Text>
          </View>
          
          <View style={styles.nextPaymentRow}>
            <Text style={styles.nextPaymentLabel}>Jatuh Tempo:</Text>
            <Text style={styles.nextPaymentValue}>{formatDate(cicilanData.nextPayment.due_date)}</Text>
          </View>
          
          <Button 
            mode="contained" 
            style={styles.payButton}
            onPress={() => {
              // Navigate to payment screen with cicilan_id
              navigation.navigate('PembayaranCicilan', { 
                cicilanId: cicilanData.nextPayment.cicilan_id,
                amount: cicilanData.nextPayment.amount,
                projectName: cicilanData.nextPayment.project_name
              });
            }}
          >
            Bayar Sekarang
          </Button>
        </Card>
      )}
      
      <View style={styles.cardRow}>
        <TouchableOpacity 
          style={[styles.outlinedCard, isVerifying && styles.disabledCard]} 
          onPress={() => {
            if (!isVerifying) {
              navigation.push('Pengajuan');
            } else {
              Alert.alert(
                'Akses Terbatas',
                'Fitur pengajuan hanya tersedia setelah akun Anda terverifikasi.',
                [{ text: 'OK' }]
              );
            }
          }}
        >
          <View style={{flexDirection: 'row'}}>
            <Icon name="file" size={24} color={isVerifying ? "#999" : "#2CBCB4"} />
            <Text style={[styles.cardBlueText, isVerifying && styles.disabledText]}>Pengajuan</Text>
          </View>
          {isVerifying && <Icon name="lock" size={16} color="#999" style={styles.lockIcon} />}
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.outlinedCard, isVerifying && styles.disabledCard]} 
          onPress={() => {
            if (!isVerifying) {
              navigation.push('RiwayatPengajuan');
            } else {
              Alert.alert(
                'Akses Terbatas',
                'Fitur riwayat hanya tersedia setelah akun Anda terverifikasi.',
                [{ text: 'OK' }]
              );
            }
          }}
        >
          <View style={{flexDirection: 'row'}}>
            <Icon name="history" size={24} color={isVerifying ? "#999" : "#2CBCB4"} />
            <Text style={[styles.cardBlueText, isVerifying && styles.disabledText]}>Riwayat</Text>
          </View>
          {isVerifying && <Icon name="lock" size={16} color="#999" style={styles.lockIcon} />}
        </TouchableOpacity>
      </View>
      
      <Card style={styles.loanCard}>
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
        <Text style={styles.boldText}>{bulan} Bulan</Text>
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
        
        <View style={styles.simulationResultContainer}>
          <View style={styles.simulationResult}>
            <Text style={styles.simulationLabel}>Perkiraan Cicilan per Bulan</Text>
            <Text style={styles.simulationValue}>{formatRupiah(cicilanPerBulan)}</Text>
          </View>
        </View>
      </Card>
      
      <View style={styles.promoHeader}>
        <Text style={styles.boldText}>Promo & Informasi</Text>
      </View>
      <Card style={styles.promoCard}>
        <Text style={styles.promoTitle}>Panduan</Text>
        <Text style={styles.promoMainText}>Gimana Cara Ngajuin Cicilan?</Text>
        <Text style={styles.promoSubText}>Cek Disini!</Text>
      </Card>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white', padding: 20 },
  headerContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  logo: { width: 100, height: 100, resizeMode: 'contain', marginTop: -10 },
  greeting: { fontSize: 20, fontWeight: 'bold', marginTop: -10 },
  subGreeting: { color: 'gray', marginTop: 5, marginBottom: 20 },
  settingsButton: { borderWidth: 1, borderColor: 'grey', padding: 10, borderRadius: 10, width: 40, alignItems: 'center' },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10, marginTop: 20 },
  card: { flex: 1, padding: 16, borderRadius: 10, marginHorizontal: 5 },
  greenCard: { backgroundColor: '#2CBCB4' },
  redCard: { backgroundColor: '#EC537F' },
  blueCard: { backgroundColor: '#2D9CDB' },
  orangeCard: { backgroundColor: '#F2994A' },
  input: { 
    borderBottomWidth: 1, 
    borderBottomColor: '#2D9CDB', 
    fontSize: 18, 
    color: 'black', 
    paddingBottom: 5, 
    marginBottom: 15 
  },
  cardText: { fontSize: 12, color: 'white', marginTop: 5 },
  cardValue: { fontSize: 18, fontWeight: 'bold', color: 'white' },
  outlinedCard: { flex: 1, padding: 10, borderRadius: 10, alignItems: 'center', marginHorizontal: 5, backgroundColor: 'white', borderWidth: 1, borderColor: '#E0E0E0', flexDirection: 'row',  },
  cardBlueText: { fontSize: 14, color: 'black', marginTop:3, marginLeft: 8, fontWeight: 'bold' },
  loanCard: { padding: 16, borderRadius: 10, borderWidth: 1, borderColor: '#2CBCB4', marginTop: 16 },
  label: { 
    fontSize: 16, 
    color: '#4F4F4F', 
    marginTop: 10 
  },
  boldText: { fontSize: 18, fontWeight: 'bold', color: '#333333', textAlign: 'center', marginTop: 6 },
  slider: { width: '100%', height: 40, marginBottom: 15 },
  promoHeader: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 10, marginTop: 20 },
  linkText: { color: '#20B2AA' },
  promoCard: { backgroundColor: '#004D40', padding: 20, borderRadius: 10, marginBottom: 50 },
  promoTitle: { color: '#20B2AA', fontWeight: 'bold' },
  promoMainText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  promoSubText: { color: 'white' },
  
  // Simulasi Result Styles
  simulationResultContainer: {
    marginTop: 15,
    backgroundColor: '#F8F8F8',
    borderRadius: 8,
    padding: 15,
  },
  simulationResult: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  simulationLabel: {
    fontSize: 14,
    color: '#555',
  },
  simulationValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2CBCB4',
  },
  
  // Styles untuk detail pembayaran berikutnya
  nextPaymentCard: {
    marginTop: 20,
    padding: 16,
    borderRadius: 10,
    backgroundColor: '#FFF9F9',
    borderWidth: 1,
    borderColor: '#FFDCE0',
  },
  nextPaymentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  nextPaymentTitle: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: 'bold',
    color: '#EC537F',
  },
  nextPaymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 5,
  },
  nextPaymentLabel: {
    fontSize: 14,
    color: '#666',
  },
  nextPaymentValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
  payButton: {
    marginTop: 15,
    backgroundColor: '#EC537F',
  },
  
  // Loading styles
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'white',
  },
  loadingText: {
    marginTop: 10,
    color: '#2CBCB4',
    fontSize: 16,
  },
  
  // Verifying styles
  verifyingContainer: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollView: {
    flex: 1,
  },
  verifyingHeader: {
    backgroundColor: '#2CBCB4',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  backButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 25,
    padding: 8,
  },
  verifyingHeaderText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  verifyingContent: {
    padding: 20,
    alignItems: 'center',
  },
  iconContainer: {
    backgroundColor: 'rgba(44, 188, 180, 0.1)',
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 20,
  },
  verifyingTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1E1E1E',
    marginBottom: 10,
    textAlign: 'center',
  },
  verifyingDescription: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  verifyingCard: {
    width: '100%',
    padding: 15,
    marginVertical: 10,
    borderRadius: 10,
    elevation: 3,
  },
  verifyingCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  verifyingCardInfo: {
    marginLeft: 15,
    flex: 1,
  },
  verifyingCardTitle: {
    fontSize: 12,
    color: '#666',
  },
  verifyingCardValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  verifyingDivider: {
    height: 1,
    backgroundColor: '#E0E0E0',
  },
  verifyingStepsContainer: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 15,
    marginTop: 20,
  },
  verifyingStepsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  verifyingStep: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  verifyingStepBullet: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#2CBCB4',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  verifyingStepBulletText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,
  },
  verifyingStepText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  verifyingNote: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 20,
    marginBottom: 20,
  },
  refreshButton: {
    backgroundColor: '#2CBCB4',
    borderRadius: 30,
    width: '100%',
    marginBottom: 10,
  },
  contactButton: {
    borderColor: '#2CBCB4',
    borderRadius: 30,
    width: '100%',
    marginBottom: 30,
  },
  
  // Styles untuk verification banner
  verificationBanner: {
    marginTop: 10,
    marginBottom: 10,
    padding: 16,
    backgroundColor: '#FFF8E1',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FFD54F',
  },
  bannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  bannerTextContainer: {
    marginLeft: 12,
    flex: 1,
  },
  bannerTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FF8C00',
    marginBottom: 4,
  },
  bannerSubtitle: {
    fontSize: 12,
    color: '#666',
    lineHeight: 16,
  },
  checkStatusButton: {
    borderColor: '#FF8C00',
    borderRadius: 20,
  },
  
  // Styles untuk disabled cards
  disabledCard: {
    backgroundColor: '#F5F5F5',
    borderColor: '#E0E0E0',
    opacity: 0.6,
  },
  disabledText: {
    color: '#999',
  },
  disabledDashboard: {
    opacity: 0.5,
    backgroundColor: '#F5F5F5',
  },
  disabledCardText: {
    color: '#ccc',
  },
  lockIcon: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
});

export default HomeCust;