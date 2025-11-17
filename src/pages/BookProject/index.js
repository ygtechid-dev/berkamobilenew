import React, { useState } from "react";
import { ImageBackground, TextInput } from "react-native";
import { View, Text, Image, TouchableOpacity, StyleSheet } from "react-native";
import { Card, Button, Divider, Modal } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import BackGS from "../../assets/bground.png";
import { ScrollView } from "react-native";
import { Alert } from "react-native";
import { ActivityIndicator } from "react-native";
import axios from "axios";
import { API_URL } from "../../context/APIUrl";

const BookProject = ({navigation, route}) => {
  const {dataProj, userData, saldoUser} = route.params;
  const [investment, setInvestment] = useState("10000000"); // Default value
  const [investments, setInvestments] = useState('');
  const [formattedInvestment, setFormattedInvestment] = useState('');
  const [loading, setLoading] = useState(false)

  console.log('sdddd', saldoUser);
  

  const formatToRupiah = (amount) => {
    // Pastikan amount adalah number
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    
    // Format angka dengan pemisah ribuan (titik)
    const formattedNumber = numAmount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    
    // Tambahkan awalan 'Rp '
    return `Rp ${formattedNumber}`;
  };

  const formatNumberWithDots = (value) => {
    if (value === undefined || value === null) return '0';
    
    // Jika sudah string, pastikan konversi ke number dulu untuk menghindari format aneh
    const numValue = typeof value === 'string' ? parseInt(value.replace(/\D/g, '')) : value;
    
    // Format dengan titik sebagai pemisah ribuan
    return numValue.toLocaleString('id-ID').replace(/,/g, '.');
  };

const updateInvestment = async () => {
  // Validasi input
  if (!investment || parseInt(investment) <= 0) {
    Alert.alert('Error', 'Jumlah investasi harus lebih dari 0');
    return;
  }

  const investAmount = parseInt(investment);

  // Ambil saldo user terbaru
  try {
    setLoading(true);
    
    // Ambil data saldo user
    const userBalanceResponse = await axios.get(
      `${API_URL}/balances/${userData.id}`
    );
    
    const userBalance = userBalanceResponse.data.data.total_balance;
    
    // Cek apakah saldo mencukupi
    if (investAmount > userBalance) {
      Alert.alert(
        'Saldo Tidak Cukup',
        `Saldo Anda Rp ${formatNumberWithDots(userBalance)} tidak mencukupi untuk investasi sebesar Rp ${formattedInvestment}`,
        [{ text: 'OK' }]
      );
      setLoading(false);
      return;
    }
    
    // Jika saldo mencukupi, lanjutkan proses investasi
    const response = await axios.post(
      `${API_URL}/investment-projects/${dataProj.id}/update-investment`,
      {
        amount: investment,
        user_id: userData.id
      },
      {
        headers: {
          'Content-Type': 'application/json',
        }
      }
    );

    console.log('respppon', response.data);
    
    // Jika sukses tambahkan investasi, kurangi saldo user
    if (response.data.status === 'success') {
      try {
        // Kurangi saldo user
        const balanceResponse = await axios.patch(
          `${API_URL}/users/${userData.id}/balance`,
          {
            amount: investAmount,
            operation: 'subtract'
          },
          {
            headers: {
              'Content-Type': 'application/json',
            }
          }
        );
        
        console.log('balance update response', balanceResponse.data);
        
        // Investasi dan pengurangan saldo berhasil
        Alert.alert(
          'Sukses',
          'Investasi berhasil ditambahkan',
          [
            {
              text: 'OK',
              onPress: () => {
                // Reset form
                setInvestment('');
                setFormattedInvestment('');
                
                // Navigate to success page
                navigation.push('TransactionSuccess', {
                  projectData: dataProj,
                  transactionAmount: investAmount,
                  newBalance: balanceResponse.data.data.current_balance
                });
              }
            }
          ]
        );
      } catch (balanceError) {
        console.error('Error updating balance:', balanceError);
        
        // Investasi berhasil tapi pengurangan saldo gagal
        // Ini kasus yang kompleks dan mungkin memerlukan rollback transaksi
        // Untuk sementara, kita beri tahu user
        Alert.alert(
          'Perhatian',
          'Investasi telah berhasil ditambahkan tetapi terjadi masalah saat memperbarui saldo. Silakan hubungi admin.',
          [
            {
              text: 'OK',
              onPress: () => {
                navigation.push('TransactionSuccess', {
                  projectData: dataProj
                });
              }
            }
          ]
        );
      }
    }
  } catch (error) {
    console.error('Error updating investment:', error);
    
    let errorMessage = 'Gagal memperbarui investasi';
    
    // Cek jika ada response error dari server
    if (error.response && error.response.data && error.response.data.message) {
      errorMessage = error.response.data.message;
    }
    
    Alert.alert('Error', errorMessage);
  } finally {
    setLoading(false);
  }
};


  return (
    <>
    <View style={styles.container}>
      {/* Header */}
      <ScrollView>
      <View>
      <ImageBackground source={BackGS} style={{ height: 200 }}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.iconButton} onPress={() => navigation.goBack()}>
            <Icon name="arrow-left" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Project #{dataProj.id}</Text>
          <TouchableOpacity style={styles.iconButton}>
            <Icon name="magnify" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </ImageBackground>

      {/* Product Card */}
      <Card style={styles.card}>
        <Image
          source={{
            uri: dataProj.url_foto_project,
          }} // Ganti dengan URL gambar produk
          style={styles.productImage}
        />
        <Text style={styles.productTitle}>{dataProj.project_name}</Text>
        <Text style={styles.price}>
         {formatToRupiah(dataProj.total_investment)} dari <Text style={styles.bold}>{formatToRupiah(dataProj.total_price)}</Text>
        </Text>

        <View style={styles.infoContainer}>
          <Text style={styles.infoText}>Uang Muka</Text>
          <Text style={styles.infoValue}>{formatToRupiah(dataProj.down_payment)}</Text>
        </View>
        <View style={styles.infoContainer}>
          <Text style={styles.infoText}>Biaya Cicilan per Bulan</Text>
          <Text style={styles.infoValue}>{formatToRupiah(dataProj.monthly_installment)}</Text>
        </View>
        <View style={styles.infoContainer}>
          <Text style={styles.infoText}>Waktu Cicilan</Text>
          <Text style={styles.infoValue}>{dataProj.estimated_completion_months} Bulan</Text>
        </View>
        <View style={styles.infoContainer}>
          <Text style={styles.infoText}>Profit Investor</Text>
          <Text style={[styles.infoValue, styles.bold]}>{dataProj.investor_profit_percentage} %</Text>
        </View>

        <Divider style={{ marginTop: 24, marginBottom: 24 }} />

        {/* Investment Section */}
        <View style={styles.investSection}>
  <Text style={styles.sectionTitle}>Set Invest</Text>
  <Text style={styles.sectionSubtitle}>
    Berapa Jumlah yang Akan di Invest
  </Text>

  {/* TextInput untuk jumlah investasi dengan format titik */}
  <TextInput
    style={styles.input}
    value={formattedInvestment}
    onChangeText={(text) => {
      // Hapus semua karakter non-digit (titik, koma, dll)
      const numericValue = text.replace(/\D/g, '');
      
      // Simpan nilai numerik asli
      setInvestment(numericValue);
      
      // Format dengan titik sebagai pemisah ribuan
      if (numericValue === '') {
        setFormattedInvestment('');
      } else {
        setFormattedInvestment(
          Number(numericValue).toLocaleString('id-ID').replace(/,/g, '.')
        );
      }
    }}
    keyboardType="numeric"
    placeholder="Masukkan jumlah investasi"
  />

  {/* Persentase investasi */}

</View>

        <Button mode="contained" style={styles.button} onPress={updateInvestment}>
          Proses
      </Button>
      </Card>
      </View>
      </ScrollView>
     
     
    </View>
    <Modal visible={loading}>
      <ActivityIndicator size="large" color="black" style={{alignSelf: 'center'}} />
    </Modal>
    
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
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
  button: {
    width: '100%',
    backgroundColor: '#2ABCB4',
    padding: 8,
    borderRadius: 20,
    marginTop: 50, marginBottom: 50
  },
  loginText: {
    marginTop: 20,
    color: 'gray',
    fontSize: 14,
  },
  card: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 40,
    borderTopRightRadius: 40,
    padding: 20,
    elevation: 2,
    marginTop: -110,
    flex: 1,
  },
  productImage: {
    width: 120,
    height: 120,
    resizeMode: "contain",
    marginBottom: 10,
    alignSelf: "center",
  },
  productTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 5,
    color: "black",
  },
  price: {
    fontSize: 14,
    color: "#666",
    marginBottom: 20,
    marginTop: 5,
  },
  bold: {
    fontWeight: "bold",
    color: "#000",
  },
  infoContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "100%",
    marginVertical: 2,
  },
  infoText: {
    fontSize: 14,
    color: "#666",
  },
  infoValue: {
    fontSize: 14,
    color: "#000",
  },
  investSection: {
    backgroundColor: "#fff",
    borderRadius: 12,
    marginHorizontal: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: 'black'
  },
  sectionSubtitle: {
    fontSize: 14,
    color: "#666",
    marginBottom: 10,
    color: 'black'

  },
  input: {
    width: "100%",
    height: 50,
    borderBottomWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    paddingHorizontal: 10,
    fontSize: 20,
    textAlign: "center",
    marginBottom: 10,
    color: 'black'

  },
  percentageContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
    marginRight: 10,
    

  },
  percentageButton: {
    backgroundColor: "#F1FBF5",
    borderRadius: 8,
    paddingHorizontal: 15,
    marginHorizontal: 5,
    marginRight: 10
    
  },
});

export default BookProject;
