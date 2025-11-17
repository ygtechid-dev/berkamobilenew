import React, { useState, useEffect, useCallback } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ImageBackground, ScrollView, ActivityIndicator } from "react-native";
import { Card, Button, Modal, Portal, Provider } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import axios from "axios";
import { API_URL } from "../../context/APIUrl";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';

const banks = [
  { name: "Bank BCA" },
  { name: "Bank BSI" },
  { name: "Bank Mandiri" },
  { name: "Bank BNI" },
  { name: "Bank BRI" },
];

const RiwayatPengajuan = ({ navigation }) => {
  const [selectedBank, setSelectedBank] = useState(null);
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [userData, setUserData] = useState({});
  const [applications, setApplications] = useState({
    pending: [],
    confirmed: [],
    approved: [],
    rejected: []
  });

  // Fungsi format angka ke Rupiah
  const formatRupiah = (value) => {
    return `Rp${Number(value).toLocaleString('id-ID')}`;
  };

  // Format tanggal dari ISO ke format Indonesia
  const formatDate = (isoDate) => {
    const date = new Date(isoDate);
    return date.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }).replace(/\//g, '-');
  };
  
  // Fungsi untuk mengambil data pengguna
  const getDataUser = async () => {
    setLoading(true);
    setError(null);
    try {
      // Ambil data user dari AsyncStorage
      const user = await AsyncStorage.getItem('@user_data');
      const usrs = JSON.parse(user);
      
      // Ambil data pengguna
      const response = await axios.get(`${API_URL}/api/nasabah/${usrs.id}`);
      console.log('Data pengguna:', response.data.data);
      
      setUserData(response.data.data);
      
      // Jika user ID tersedia, ambil data pengajuan
      if (response.data.data.id) {
        await fetchApplications(response.data.data);
      }
    } catch (error) {
      console.error('Error mengambil data pengguna:', error.response?.data || error.message);
      setError('Gagal memuat data pengguna. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };
  
  // Fungsi untuk mengambil data pengajuan dari project_barang - UPDATED
  const fetchApplications = async (userId) => {
    try {
      console.log('Fetching applications for user ID:', userId.id_member);
      
      // Ambil data pengajuan dari endpoint yang sudah dibuat
      const response = await axios.get(`${API_URL}/api/pengajuan/nasabah/${userId.id_member}`);
      

      if (response.data.status === 'success') {
        const projects = response.data.data;
        console.log('Projects data:', projects);
        
        // Kelompokkan berdasarkan status project
        const groupedApplications = {
          pending: [],
          confirmed: [], 
          approved: [],
          rejected: []
        };
        
        projects.forEach(project => {
          // Mapping status project ke kategori aplikasi
          const applicationItem = {
            id: project.id,
            kode_project: project.kode_project,
            nama_barang: project.nama_barang,
            harga_barang: project.harga_barang,
            target_funding: project.target_funding,
            total_funded: project.total_funded || 0,
            funding_percentage: project.funding_percentage || 0,
            durasi_cicilan: project.durasi_cicilan,
            uang_muka: project.uang_muka,
            cicilan_per_bulan: project.cicilan_per_bulan,
            status_project: project.status,
            tanggal_pengajuan: project.created_at,
            has_active_cicilan: project.has_active_cicilan,
            cicilan: project.cicilan || [],
            funding_details: project.funding || []
          };
          
          // Kategorisasi berdasarkan status project
          switch (project.status) {
            case 'OPEN_FUNDING':
            case 'DRAFT':
              groupedApplications.pending.push({
                ...applicationItem,
                display_status: 'Proses Verifikasi',
                status_color: '#FEE440',
                status_text_color: '#000'
              });
              break;
              
            case 'FUNDED':
              // Jika sudah funded tapi belum ada cicilan aktif
              if (!project.has_active_cicilan) {
                groupedApplications.confirmed.push({
                  ...applicationItem,
                  display_status: 'Pengajuan Diterima',
                  status_color: '#FFB347',
                  status_text_color: '#000'
                });
              } else {
                groupedApplications.approved.push({
                  ...applicationItem,
                  display_status: 'Cicilan Aktif',
                  status_color: '#5BA79F',
                  status_text_color: 'white'
                });
              }
              break;
              
            case 'AVAILABLE':
              groupedApplications.approved.push({
                ...applicationItem,
                display_status: 'Sedang Berjalan',
                status_color: '#5BA79F',
                status_text_color: 'white'
              });
              break;
              
            case 'COMPLETED':
              groupedApplications.approved.push({
                ...applicationItem,
                display_status: 'Selesai',
                status_color: '#4CAF50',
                status_text_color: 'white'
              });
              break;
              
            case 'CANCELLED':
            case 'REJECTED':
              groupedApplications.rejected.push({
                ...applicationItem,
                display_status: 'Ditolak',
                status_color: '#FF6B6B',
                status_text_color: 'white'
              });
              break;
              
            default:
              // Status tidak dikenal, masukkan ke pending
              groupedApplications.pending.push({
                ...applicationItem,
                display_status: project.status,
                status_color: '#E0E0E0',
                status_text_color: '#000'
              });
          }
        });
        
        console.log('Grouped applications:', groupedApplications);
        setApplications(groupedApplications);
        
      } else {
        console.log('No applications found for user');
        setApplications({
          pending: [],
          confirmed: [],
          approved: [],
          rejected: []
        });
      }
      
    } catch (error) {
      console.error('Error fetching applications:', error.response?.data || error.message);
      
      if (error.response?.status === 404) {
        // User belum ada pengajuan
        setApplications({
          pending: [],
          confirmed: [],
          approved: [],
          rejected: []
        });
      } else {
        setError('Gagal memuat data pengajuan. Silakan coba lagi.');
      }
    }
  };
  
  // Handle navigasi berdasarkan status pengajuan - UPDATED
  const handleItemPress = (item) => {
    console.log('Item pressed:', item);
    
    switch (item.status_project) {
      // case 'OPEN_FUNDING':
      // case 'DRAFT':
      //   // Menunggu funding, tampilkan detail project
      //   navigation.push('ProjectDetail', { 
      //     projectId: item.id,
      //     projectCode: item.kode_project 
      //   });
      //   break;
        
      case 'FUNDED':
        if (!item.has_active_cicilan) {
          // Sudah funded tapi belum ada cicilan, perlu konfirmasi
          navigation.push('ConfirmationReview', { item });
        } else {
          // Sudah ada cicilan aktif
          navigation.push('DetailCicilan', { itemId: item.id });
        }
        break;
        
      case 'AVAILABLE':
        // Cicilan sedang berjalan
        navigation.push('DetailCicilan', { itemId: item.id });
        break;
        
      case 'COMPLETED':
        // Cicilan selesai, tampilkan riwayat lengkap
        navigation.push('CicilanHistory', { itemId: item.id });
        break;
        
      case 'CANCELLED':
      case 'REJECTED':
        // Ditolak, tampilkan alasan
        alert(`Pengajuan "${item.nama_barang}" ditolak.\nSilakan buat pengajuan baru.`);
        break;
        
      default:
        // Status tidak dikenal
        // navigation.push('ProjectDetail', { 
        //   projectId: item.id,
        //   projectCode: item.kode_project 
        // });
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

  // Updated StatusItem component dengan data yang lebih lengkap
  const StatusItem = ({ item }) => {
    const getSubtitle = () => {
      switch (item.status_project) {
        case 'OPEN_FUNDING':
        case 'DRAFT':
          return `Pengajuan anda sedang dalam proses verifikasi Berkaniaga`;
        case 'FUNDED':
          return item.has_active_cicilan ? 
            `Cicilan aktif • ${item.cicilan.length} pembayaran` : 
            'Silahkan melakukan pembayaran DP / Uang Muka';
        case 'AVAILABLE':
          return `Cicilan berjalan • Kode: ${item.kode_project}`;
        case 'COMPLETED':
          return `Cicilan selesai • Kode: ${item.kode_project}`;
        default:
          return `Kode: ${item.kode_project}`;
      }
    };

    const getIcon = () => {
      switch (item.status_project) {
        case 'OPEN_FUNDING':
        case 'DRAFT':
          return 'account-group-outline';
        case 'FUNDED':
          return item.has_active_cicilan ? 'calendar-check' : 'check-circle-outline';
        case 'AVAILABLE':
          return 'calendar-clock';
        case 'COMPLETED':
          return 'check-all';
        case 'CANCELLED':
        case 'REJECTED':
          return 'close-circle-outline';
        default:
          return 'information-outline';
      }
    };

    return (
      <TouchableOpacity 
        onPress={() => handleItemPress(item)} 
        style={styles.statusItemContainer}
      >
        <View style={[styles.iconContainer, { backgroundColor: '#5BA79F' }]}>
          <Icon name={getIcon()} size={24} color="white" />
        </View>
        <View style={styles.contentContainer}>
          <Text style={styles.titleText}>{item.nama_barang}</Text>
          <Text style={styles.subtitleText}>{getSubtitle()}</Text>
          <Text style={styles.dateText}>{formatDate(item.tanggal_pengajuan)}</Text>
        </View>
        <View style={[
          styles.statusBadge, 
          { backgroundColor: item.status_color }
        ]}>
          <Text style={[
            styles.statusText, 
            { color: item.status_text_color }
          ]}>
            {item.display_status}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.centeredContainer}>
        <ActivityIndicator size="large" color="#5BA79F" />
        <Text style={styles.loadingText}>Memuat data...</Text>
      </View>
    );
  }

  if (error) {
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

  // Hitung total aplikasi
  const totalApplications = applications.pending.length + 
                           applications.confirmed.length + 
                           applications.approved.length + 
                           applications.rejected.length;

  return (
    <Provider>
      <View style={styles.container}>
        <ScrollView>
          {/* Header */}
          <ImageBackground source={require("../../assets/bground.png")} style={styles.headerBackground}>
            <View style={styles.header}>
              <TouchableOpacity style={styles.iconButton} onPress={() => navigation.goBack()}>
                <Icon name="arrow-left" size={24} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Riwayat Pengajuan</Text>
              <TouchableOpacity style={styles.iconButton}>
                <Icon name="magnify" size={24} color="#fff" />
              </TouchableOpacity>
            </View>
          </ImageBackground>

          {/* Card Section */}
          <Card style={styles.card}>
            {totalApplications === 0 ? (
              <View style={styles.emptyStateContainer}>
                <Icon name="file-document-outline" size={80} color="#E0E0E0" />
                <Text style={styles.emptyStateTitle}>Belum Ada Pengajuan</Text>
                <Text style={styles.emptyStateText}>
                  Anda belum memiliki pengajuan cicilan. Silakan buat pengajuan baru.
                </Text>
                <Button 
                  mode="contained" 
                  style={styles.createButton}
                  onPress={() => navigation.navigate('Pengajuan')}
                >
                  Buat Pengajuan
                </Button>
              </View>
            ) : (
              <>
                {/* Mencari Investor */}
                {applications.pending.length > 0 && (
                  <>
                    <Text style={styles.sectionTitle}>Mencari Investor ({applications.pending.length})</Text>
                    {applications.pending.map((item, index) => (
                      <StatusItem key={`pending-${index}`} item={item} />
                    ))}
                  </>
                )}
                
                {/* Perlu Konfirmasi */}
                {applications.confirmed.length > 0 && (
                  <>
                    <Text style={styles.sectionTitle}>Siap Cicilan ({applications.confirmed.length})</Text>
                    {applications.confirmed.map((item, index) => (
                      <StatusItem key={`confirmed-${index}`} item={item} />
                    ))}
                  </>
                )}
                
                {/* Cicilan Aktif */}
                {applications.approved.length > 0 && (
                  <>
                    <Text style={styles.sectionTitle}>Cicilan Aktif ({applications.approved.length})</Text>
                    {applications.approved.map((item, index) => (
                      <StatusItem key={`approved-${index}`} item={item} />
                    ))}
                  </>
                )}
                
                {/* Ditolak */}
                {applications.rejected.length > 0 && (
                  <>
                    <Text style={styles.sectionTitle}>Ditolak ({applications.rejected.length})</Text>
                    {applications.rejected.map((item, index) => (
                      <StatusItem key={`rejected-${index}`} item={item} />
                    ))}
                  </>
                )}
              </>
            )}
          </Card>
        </ScrollView>

        {/* Modal for Bank Selection */}
        <Portal>
          <Modal visible={visible} onDismiss={() => setVisible(false)} contentContainerStyle={styles.modalContainer}>
            <Text style={styles.modalTitle}>Pilih Bank</Text>
            {banks.map((bank, index) => (
              <TouchableOpacity key={index} style={styles.bankItem} onPress={() => { setSelectedBank(bank); setVisible(false); }}>
                <Text style={styles.bankText}>{bank.name}</Text>
              </TouchableOpacity>
            ))}
          </Modal>
        </Portal>
      </View>
    </Provider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  centeredContainer: {
    flex: 1,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  headerBackground: {
    height: 180,
    paddingBottom: 20,
  },
  header: {
    paddingVertical: 15,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  iconButton: {
    padding: 10,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: 50,
  },
  headerTitle: {
    fontSize: 18,
    color: "#fff",
    fontWeight: "bold",
  },
  card: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    padding: 20,
    marginTop: -100,
    minHeight: 600
  },
  sectionTitle: {
    fontSize: 16,
    color: 'gray',
    marginBottom: 15,
    marginTop: 20,
    fontWeight: '600'
  },
  statusItemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    padding: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  iconContainer: {
    padding: 15,
    borderRadius: 10,
  },
  contentContainer: {
    flex: 1,
    marginLeft: 15,
  },
  titleText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 4,
  },
  subtitleText: {
    fontSize: 13,
    color: '#666',
    marginBottom: 2,
  },
  dateText: {
    fontSize: 12,
    color: '#999',
  },
  statusBadge: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
  },
  statusText: {
    fontWeight: 'bold',
    fontSize: 12,
  },
  emptyStateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  createButton: {
    backgroundColor: '#5BA79F',
    paddingHorizontal: 24,
  },
  modalContainer: {
    backgroundColor: "white",
    padding: 20,
    marginHorizontal: 20,
    borderRadius: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
    textAlign: "center",
  },
  bankItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  bankText: {
    fontSize: 16,
    color: "#333",
  },
  loadingText: {
    marginTop: 10,
    color: "#5BA79F",
    fontSize: 16
  },
  errorTitle: {
    marginTop: 10,
    fontSize: 18,
    fontWeight: "bold",
    color: "#333"
  },
  errorText: {
    marginTop: 5,
    color: "#666",
    textAlign: "center",
    marginBottom: 20
  },
  retryButton: {
    backgroundColor: "#5BA79F",
    paddingHorizontal: 30
  },
  buttonText: {
    color: 'white'
  }
});

export default RiwayatPengajuan;