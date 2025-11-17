import React from "react";
import { ImageBackground } from "react-native";
import { View, Text, Image, StyleSheet, TouchableOpacity } from "react-native";
import { Card, Divider } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import BackGS from "../../assets/bgsuc.png";
import ICsuc from "../../assets/icsuc.png";
import { useFocusEffect } from '@react-navigation/native';

const WithdrawSuccess = ({ navigation, route }) => {
  // Ekstrak data dari parameter route
  const { withdrawData, userData } = route.params || {};
  
  // Tentukan apakah user adalah investor atau nasabah
  const isInvestor = userData?.user_investor ? true : false;
  
  // Ambil data sesuai tipe user
  const accountName = isInvestor 
    ? userData?.user_investor?.nama_lengkap 
    : userData?.nama_lengkap;
    
  const bankName = isInvestor 
    ? userData?.user_investor?.bank_transfer 
    : userData?.bank;
    
  const accountNumber = isInvestor 
    ? userData?.user_investor?.nomor_rekening 
    : userData?.noRekening;
  
  // Format tanggal dan waktu
  const formatDateTime = (dateString) => {
    if (!dateString) return "-";
    
    const date = new Date(dateString);
    const hours = date.getHours().toString().padStart(2, '0');
    const minutes = date.getMinutes().toString().padStart(2, '0');
    
    return `${hours}:${minutes}`;
  };
  
  // Format angka ke Rupiah
  const formatToRupiah = (amount) => {
    if (!amount) return "Rp 0";
    
    // Pastikan amount adalah number
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    
    // Format angka dengan pemisah ribuan (titik)
    const formattedNumber = numAmount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    
    // Tambahkan awalan 'Rp '
    return `Rp ${formattedNumber}`;
  };
  
  // Ambil waktu transaksi dari withdrawData
  const transactionTime = withdrawData?.created_at 
    ? formatDateTime(withdrawData.created_at) 
    : new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  
  return (
    <ImageBackground source={BackGS} style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Terima Kasih</Text>
      </View>
      
      <Card style={styles.card}>
        <View style={styles.iconContainer}>
          <Image source={ICsuc} style={{width: 80, height: 80}} />
        </View>
        <Text style={styles.successText}>Pengajuan Tarik Dana Berhasil!</Text>
        <Text style={styles.subText}>Proses Tarik Dana sedang Kami Proses</Text>
        <Text style={styles.amount}>
          {withdrawData?.amount_withdraw
            ? formatToRupiah(withdrawData.amount_withdraw)
            : "Rp 0"}
        </Text>

        <Divider style={{marginTop: 16, marginBottom: 16}}/>
        
        <View style={styles.projectContainer}>
          <Text style={styles.projectText}>Destinasi </Text>
          <View style={styles.productContainer}>
            <View style={styles.iconCircle}>
              <Icon name="bank-outline" size={28} color="#1EAAA6" />
            </View>
            <View style={styles.productInfo}>
              <Text style={styles.productTitle}>
                {accountName || "-"}
              </Text>
              <Text style={styles.productDetails}>
                {bankName || "-"} {accountNumber || "-"} • {transactionTime}
              </Text>
            </View>
          </View>
          
          {withdrawData?.status && (
            <View style={styles.statusContainer}>
              <Text style={styles.statusLabel}>Status:</Text>
              <View style={[
                styles.statusBadge, 
                { backgroundColor: getStatusColor(withdrawData.status).bgColor }
              ]}>
                <Text style={[
                  styles.statusText, 
                  { color: getStatusColor(withdrawData.status).textColor }
                ]}>
                  {getStatusLabel(withdrawData.status)}
                </Text>
              </View>
            </View>
          )}
          
          <Text style={styles.infoText}>
            Penarikan dana sedang diproses dan akan dikirim ke rekening Anda dalam waktu 1-3 hari kerja.
          </Text>
        </View>
        
        <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('Home')}>
          <Text style={styles.buttonText}>Selesai</Text>
        </TouchableOpacity>
      
      </Card>
    </ImageBackground>
  );
};

// Fungsi untuk mendapatkan warna berdasarkan status
const getStatusColor = (status) => {
  switch (status) {
    case 'completed':
      return { bgColor: '#e6f7ee', textColor: '#10b981' };
    case 'rejected':
      return { bgColor: '#fee2e2', textColor: '#ef4444' };
    case 'pending':
    default:
      return { bgColor: '#fff8e6', textColor: '#f59e0b' };
  }
};

// Fungsi untuk mendapatkan label status
const getStatusLabel = (status) => {
  switch (status) {
    case 'completed':
      return 'Selesai';
    case 'rejected':
      return 'Ditolak';
    case 'pending':
    default:
      return 'Diproses';
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  header: {
    position: "absolute",
    top: 50,
  },
  headerText: {
    fontSize: 20,
    color: "#fff",
    fontWeight: "bold",
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    marginTop: -50,
    width: "90%",
    alignItems: "center",
    justifyContent: 'center'
  },
  iconContainer: {
    marginBottom: 10,
    alignItems: 'center',
  },
  successText: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 5,
    color: "#000",
    textAlign: 'center'
  },
  subText: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
  },
  amount: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#000",
    marginVertical: 10,
    textAlign: 'center'
  },
  projectContainer: {
    width: 270,
    padding: 15,
    backgroundColor: "#F5F5F5",
    borderRadius: 10,
    marginTop: 10,
  },
  projectText: {
    fontSize: 14,
    color: "#666",
    marginBottom: 5,
  },
  productContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  iconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#E8F8F2",
    justifyContent: 'center',
    alignItems: 'center'
  },
  productInfo: {
    marginLeft: 10,
    flex: 1,
  },
  productTitle: {
    fontSize: 16,
    fontWeight: "bold",
  },
  productDetails: {
    fontSize: 12,
    color: "#666",
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    justifyContent: 'space-between'
  },
  statusLabel: {
    fontSize: 14,
    color: "#666",
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  infoText: {
    fontSize: 12,
    color: "#666",
    marginTop: 10,
    fontStyle: 'italic'
  },
  button: {
    backgroundColor: "#1EAAA6",
    padding: 12,
    borderRadius: 10,
    marginTop: 20,
    width: 270,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
});

export default WithdrawSuccess;