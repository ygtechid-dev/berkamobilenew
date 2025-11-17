import React from "react";
import { View, StyleSheet, Image, ScrollView } from "react-native";
import { Text, Button, Card } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { useNavigation, useRoute } from "@react-navigation/native";

const PengajuanConfirmedSuccess = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const { itemData } = route.params || {};

  console.log('dwww', itemData);
  
  // Format angka ke format Rupiah
  const formatRupiah = (value) => {
    if (!value) return "Rp0";
    return `Rp${Number(value).toLocaleString('id-ID')}`;
  };

  // Format tanggal
  const formatDate = (dateString) => {
    if (!dateString) return "-";
    
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.headerContainer}>
        <View style={styles.successIconContainer}>
          <Icon name="check-circle" size={100} color="#4CD080" />
        </View>
        
        <Text style={styles.titleText}>Pengajuan Berhasil Dikonfirmasi!</Text>
        <Text style={styles.subtitleText}>
          Selamat! Pengajuan cicilan Anda telah dikonfirmasi dan sedang diproses.
        </Text>
      </View>

      {/* <Card style={styles.infoCard}>
        <Text style={styles.cardTitle}>Detail Pengajuan</Text>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Nama Barang</Text>
          <Text style={styles.infoValue}>{itemData?.nama_barang || "Barang Cicilan"}</Text>
        </View>
        
        <View style={styles.divider} />
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Harga Barang</Text>
          <Text style={styles.infoValueHighlight}>{formatRupiah(withdrawData?.total_harga)}</Text>
        </View>
        
        <View style={styles.divider} />
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Uang Muka</Text>
          <Text style={styles.infoValueHighlight}>{formatRupiah(withdrawData?.uang_muka)}</Text>
        </View>
        
        <View style={styles.divider} />
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Durasi Cicilan</Text>
          <Text style={styles.infoValueHighlight}>{withdrawData?.durasi_cicilan || 0} Bulan</Text>
        </View>
        
        <View style={styles.divider} />
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Cicilan per Bulan</Text>
          <Text style={styles.infoValueHighlight}>{formatRupiah(withdrawData?.cicilan_per_bulan)}</Text>
        </View>
        
        <View style={styles.divider} />
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Tanggal Konfirmasi</Text>
          <Text style={styles.infoValue}>{formatDate(new Date())}</Text>
        </View>
      </Card> */}

      <Card style={styles.nextStepsCard}>
        <View style={styles.nextStepsHeader}>
          <Icon name="information-outline" size={24} color="#2D9CDB" />
          <Text style={styles.nextStepsTitle}>Langkah Selanjutnya</Text>
        </View>
        
        <View style={styles.stepContainer}>
          <View style={styles.stepIconContainer}>
            <Text style={styles.stepNumber}>1</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Pembayaran Uang Muka</Text>
            <Text style={styles.stepDescription}>
              Lakukan pembayaran uang muka sebesar {formatRupiah(itemData.uang_muka)} melalui
              metode pembayaran yang tersedia.
            </Text>
          </View>
        </View>
        
        <View style={styles.stepContainer}>
          <View style={styles.stepIconContainer}>
            <Text style={styles.stepNumber}>2</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Verifikasi Pembayaran</Text>
            <Text style={styles.stepDescription}>
              Tim kami akan memverifikasi pembayaran uang muka Anda. Proses ini biasanya membutuhkan waktu 1-2 hari kerja.
            </Text>
          </View>
        </View>
        
        <View style={styles.stepContainer}>
          <View style={styles.stepIconContainer}>
            <Text style={styles.stepNumber}>3</Text>
          </View>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Pengiriman Barang</Text>
            <Text style={styles.stepDescription}>
              Setelah verifikasi berhasil, barang akan dikirim ke alamat pengiriman Anda.
            </Text>
          </View>
        </View>
      </Card>

      <Text style={styles.noteText}>
        Tim kami akan menghubungi Anda melalui WhatsApp untuk informasi lebih lanjut mengenai
        proses pembayaran uang muka dan jadwal pengiriman.
      </Text>

      <View style={styles.buttonContainer}>
        <Button 
          mode="contained" 
          style={styles.homeButton}
          onPress={() => navigation.navigate('HomePageCust')}
        >
          Kembali ke Beranda
        </Button>
        
        <Button 
          mode="outlined" 
          style={styles.historyButton}
          onPress={() => navigation.navigate('RiwayatPengajuan')}
        >
          Lihat Riwayat Pengajuan
        </Button>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    padding: 20
  },
  headerContainer: {
    alignItems: "center",
    marginBottom: 25
  },
  successIconContainer: {
    backgroundColor: "rgba(76, 208, 128, 0.1)",
    width: 150,
    height: 150,
    borderRadius: 75,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20
  },
  titleText: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#333333",
    textAlign: "center",
    marginBottom: 10
  },
  subtitleText: {
    fontSize: 14,
    color: "#666666",
    textAlign: "center",
    marginBottom: 20
  },
  infoCard: {
    padding: 15,
    marginBottom: 20,
    borderRadius: 10,
    elevation: 2
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333333",
    marginBottom: 15,
    textAlign: "center"
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10
  },
  infoLabel: {
    fontSize: 14,
    color: "#666666"
  },
  infoValue: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#333333",
    maxWidth: "60%",
    textAlign: "right"
  },
  infoValueHighlight: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#4CD080",
    maxWidth: "60%",
    textAlign: "right"
  },
  divider: {
    height: 1,
    backgroundColor: "#EEEEEE"
  },
  nextStepsCard: {
    padding: 15,
    marginBottom: 20,
    borderRadius: 10,
    elevation: 2,
    borderLeftWidth: 3,
    borderLeftColor: "#2D9CDB"
  },
  nextStepsHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15
  },
  nextStepsTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#2D9CDB",
    marginLeft: 8
  },
  stepContainer: {
    flexDirection: "row",
    marginBottom: 15
  },
  stepIconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#2D9CDB",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10
  },
  stepNumber: {
    color: "#FFFFFF",
    fontWeight: "bold",
    fontSize: 14
  },
  stepContent: {
    flex: 1
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#333333",
    marginBottom: 3
  },
  stepDescription: {
    fontSize: 12,
    color: "#666666"
  },
  noteText: {
    fontSize: 14,
    color: "#666666",
    fontStyle: "italic",
    textAlign: "center",
    marginBottom: 25
  },
  buttonContainer: {
    marginBottom: 30
  },
  homeButton: {
    backgroundColor: "#4CD080",
    paddingVertical: 8,
    marginBottom: 10
  },
  historyButton: {
    borderColor: "#4CD080",
    paddingVertical: 8
  }
});

export default PengajuanConfirmedSuccess;