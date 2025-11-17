import React, { useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, ActivityIndicator } from "react-native";
import { Card, Button } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import axios from "axios";
import { API_URL } from "../../context/APIUrl";

const ConfirmationReview = ({ navigation, route }) => {
  const { item } = route.params;
  console.log('tsdd', item);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fungsi format angka ke Rupiah
  const formatRupiah = (value) => {
    return `Rp${Number(value).toLocaleString('id-ID')}`;
  };

  // Format tanggal dari ISO ke format Indonesia
  const formatDate = (isoDate) => {
    const date = new Date(isoDate);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  // Fungsi untuk mengkonfirmasi pengajuan (status menjadi 'approved')
  const confirmApplication = async () => {
    // setLoading(true);
    setError(null);
    
  
      // const response = await axios.patch(`${API_URL}/installments/${item.id}/status`, {
      //   status: 'approved'
      // });
      
      // console.log('Konfirmasi response:', response.data);
      

        // Navigasi ke halaman sukses
        navigation.replace('PengajuanConfirmedSuccess', {
          itemData: item

        })
       
      
   
  };
  
  // Fungsi untuk membatalkan pengajuan (status menjadi 'rejected')
  const cancelApplication = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await axios.patch(`${API_URL}/installments/${item.id}/status`, {
        status: 'rejected',
        reason: 'Dibatalkan oleh user'
      });
      
      if (response.data.status === 'success') {
        // Navigasi kembali ke halaman riwayat
        navigation.pop(2);
      } else {
        setError('Terjadi kesalahan saat membatalkan pengajuan.');
      }
    } catch (error) {
      console.error('Error canceling application:', error.response?.data || error.message);
      setError(error.response?.data?.message || 'Terjadi kesalahan saat membatalkan pengajuan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerContainer}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="black" />
        </TouchableOpacity>
        <Text style={styles.title}>Konfirmasi Pengajuan</Text>
        <View style={{width: 24}} />
      </View>
      
      <ScrollView style={styles.scrollContainer}>
        <View style={styles.reviewContainer}>
          <View style={styles.iconCircle}>
            <Icon name="check-circle" size={70} color="#5BA79F" />
          </View>
          
          <Text style={styles.reviewTitle}>Pengajuan Disetujui!</Text>
          <Text style={styles.reviewSubtitle}>
            Selamat! Pengajuan cicilan Anda telah disetujui oleh admin.
            Silakan tinjau rincian di bawah ini dan lanjutkan proses.
          </Text>
          
          <Card style={styles.detailCard}>
            <Text style={styles.cardTitle}>Rincian Cicilan yang Disetujui</Text>
            
            <View style={styles.cardRow}>
              <Text style={styles.cardLabel}>Nama Barang</Text>
              <Text style={styles.cardValue}>{item.nama_barang}</Text>
            </View>
            
            <View style={styles.divider} />
            
            <View style={styles.cardRow}>
              <Text style={styles.cardLabel}>Harga Barang</Text>
              <Text style={styles.cardValueBold}>
                {formatRupiah(item.harga_barang)}
              </Text>
            </View>
            
            <View style={styles.divider} />
            
            <View style={styles.cardRow}>
              <Text style={styles.cardLabel}>Durasi Cicilan</Text>
              <Text style={styles.cardValueBold}>
                {item.durasi_cicilan} Bulan
              </Text>
            </View>
            
            <View style={styles.divider} />
            
            <View style={styles.cardRow}>
              <Text style={styles.cardLabel}>Uang Muka</Text>
              <Text style={styles.cardValueBold}>
                {formatRupiah(item.uang_muka)}
              </Text>
            </View>
            
            <View style={styles.divider} />
            
            <View style={styles.cardRow}>
              <Text style={styles.cardLabel}>Cicilan per Bulan</Text>
              <Text style={styles.cardValueBold}>
                {formatRupiah(item.cicilan_per_bulan)}
              </Text>
            </View>
            
            <View style={styles.divider} />
            
            <View style={styles.cardRow}>
              <Text style={styles.cardLabel}>Tanggal Pengajuan</Text>
              <Text style={styles.cardValue}>
                {formatDate(item.tanggal_pengajuan)}
              </Text>
            </View>
          </Card>
          
          <Text style={styles.termsText}>
            Dengan melanjutkan, Anda menyetujui syarat dan ketentuan cicilan yang telah ditetapkan.
          </Text>
          
          {error && <Text style={styles.errorText}>{error}</Text>}
          
          <View style={styles.buttonContainer}>
            <Button 
              mode="contained" 
              style={styles.confirmButton}
              loading={loading}
              disabled={loading}
              onPress={confirmApplication}
              labelStyle={styles.buttonText}
            >
              Proses Pengajuan
            </Button>
            
            <Button 
              mode="outlined" 
              style={styles.cancelButton}
              loading={loading}
              disabled={loading}
              onPress={cancelApplication}
            >
              Batal
            </Button>
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
  },
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  scrollContainer: {
    flex: 1,
    padding: 20
  },
  reviewContainer: {
    alignItems: 'center',
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(91, 167, 159, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20
  },
  reviewTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#5BA79F',
    marginBottom: 10,
    textAlign: 'center'
  },
  reviewSubtitle: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20
  },
  detailCard: {
    width: '100%',
    padding: 15,
    marginVertical: 15,
    borderRadius: 10,
    borderLeftWidth: 3,
    borderLeftColor: '#5BA79F'
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#5BA79F',
    marginBottom: 15,
    textAlign: 'center'
  },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10
  },
  cardLabel: {
    fontSize: 14,
    color: '#666'
  },
  cardValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    maxWidth: '60%',
    textAlign: 'right'
  },
  cardValueBold: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#5BA79F',
    maxWidth: '60%',
    textAlign: 'right'
  },
  divider: {
    height: 1,
    backgroundColor: '#EEE'
  },
  termsText: {
    fontSize: 14,
    color: '#666',
    fontStyle: 'italic',
    textAlign: 'center',
    marginVertical: 20
  },
  errorText: {
    color: '#FF6B6B',
    textAlign: 'center',
    marginBottom: 15
  },
  buttonContainer: {
    width: '100%',
  },
  confirmButton: {
    backgroundColor: '#5BA79F',
    marginBottom: 10,
    paddingVertical: 8
  },
  cancelButton: {
    borderColor: '#FF6B6B',
    marginBottom: 20
  },
  buttonText: {
    color: 'white'
  }
});

export default ConfirmationReview;