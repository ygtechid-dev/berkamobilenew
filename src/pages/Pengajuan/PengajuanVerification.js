import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from "react-native";
import { Card, Button } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";

const PengajuanVerification = ({ navigation, route }) => {
  const { item } = route.params;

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

  // Navigasi kembali ke halaman riwayat
  const goToHistory = () => {
    navigation.pop(2);
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerContainer}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color="black" />
        </TouchableOpacity>
        <Text style={styles.title}>Status Pengajuan</Text>
        <View style={{width: 24}} />
      </View>
      
      <ScrollView style={styles.scrollContainer}>
        <View style={styles.verificationContainer}>
          <View style={styles.iconCircle}>
            <Icon name="clock-outline" size={70} color="#FFA500" />
          </View>
          
          <Text style={styles.verificationTitle}>Sedang Diverifikasi</Text>
          <Text style={styles.verificationSubtitle}>
            Pengajuan cicilan Anda sedang diverifikasi oleh tim kami.
            Proses ini biasanya membutuhkan waktu 1-2 hari kerja.
            Kami akan memberi tahu Anda segera setelah proses verifikasi selesai.
          </Text>
          
          <Card style={styles.detailCard}>
            <Text style={styles.cardTitle}>Rincian Pengajuan</Text>
            
            <View style={styles.cardRow}>
              <Text style={styles.cardLabel}>Nama Barang</Text>
              <Text style={styles.cardValue}>{item.nama_barang}</Text>
            </View>
            
            <View style={styles.divider} />
            
            <View style={styles.cardRow}>
              <Text style={styles.cardLabel}>Harga Barang</Text>
              <Text style={styles.cardValueBold}>
                {formatRupiah(item.total_harga)}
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
              <Text style={styles.cardLabel}>Status</Text>
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>Menunggu Verifikasi</Text>
              </View>
            </View>
            
            <View style={styles.divider} />
            
            <View style={styles.cardRow}>
              <Text style={styles.cardLabel}>Tanggal Pengajuan</Text>
              <Text style={styles.cardValue}>
                {formatDate(item.tanggal_pengajuan)}
              </Text>
            </View>
          </Card>
          
          <Text style={styles.infoText}>
            Anda akan mendapatkan notifikasi saat status pengajuan berubah.
            Untuk informasi lebih lanjut, silakan hubungi layanan pelanggan kami.
          </Text>
          
          <View style={styles.buttonContainer}>
            <Button 
              mode="contained" 
              style={styles.historyButton}
              onPress={goToHistory}
              labelStyle={styles.buttonText}
            >
              Lihat Riwayat Pengajuan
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
  verificationContainer: {
    alignItems: 'center',
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 165, 0, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20
  },
  verificationTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFA500',
    marginBottom: 10,
    textAlign: 'center'
  },
  verificationSubtitle: {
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
    borderLeftColor: '#FFA500'
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFA500',
    marginBottom: 15,
    textAlign: 'center'
  },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    color: '#FFA500',
    maxWidth: '60%',
    textAlign: 'right'
  },
  statusBadge: {
    backgroundColor: 'rgba(255, 165, 0, 0.2)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5
  },
  statusText: {
    color: '#FFA500',
    fontSize: 12,
    fontWeight: 'bold'
  },
  divider: {
    height: 1,
    backgroundColor: '#EEE'
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginVertical: 20
  },
  buttonContainer: {
    width: '100%',
  },
  historyButton: {
    backgroundColor: '#FFA500',
    marginBottom: 20,
    paddingVertical: 8
  },
  buttonText: {
    color: 'white'
  }
});

export default PengajuanVerification;