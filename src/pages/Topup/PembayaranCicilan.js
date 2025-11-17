import React, { useState, useEffect } from "react";
import { ImageBackground, Alert, ActivityIndicator } from "react-native";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Card } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import BackGS from "../../assets/bground.png";
import { ScrollView } from "react-native";
import axios from 'axios';
import { API_URL_PROD } from '../../context/APIUrl';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PembayaranCicilan = ({ navigation, route }) => {
  const [loading, setLoading] = useState(false);
  const [userData, setUserData] = useState({});
  const [cicilanData, setCicilanData] = useState(null);

  // Get cicilan data from route params or fetch from API
  const { cicilanId, amount, projectName } = route.params || {};

  useEffect(() => {
    getUserData();
    if (cicilanId) {
      fetchCicilanDetail();
    }
  }, []);

  const getUserData = async () => {
    try {
      const user = await AsyncStorage.getItem('@user_data');
      if (user) {
        setUserData(JSON.parse(user));
      }
    } catch (error) {
      console.error('Error getting user data:', error);
    }
  };

  const fetchCicilanDetail = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API_URL_PROD}/api/cicilan/${cicilanId}`);
      if (response.data) {
        setCicilanData(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching cicilan detail:', error);
      Alert.alert('Error', 'Gagal memuat detail cicilan');
    } finally {
      setLoading(false);
    }
  };

  const formatRupiah = (amount) => {
    return `Rp${Number(amount).toLocaleString('id-ID')}`;
  };

  const handlePayment = async (paymentMethod, paymentChannel = null) => {
    if (!amount || !userData.nama_lengkap) {
      Alert.alert('Error', 'Data pembayaran tidak lengkap');
      return;
    }

    setLoading(true);

    try {
      let endpoint = '';
      
      // Debug: Log original amount
      console.log('Original amount:', amount, 'Type:', typeof amount);
      
      // Ensure amount is a number and calculate admin fee
      const baseAmount = Number(amount);
      const adminFee = Math.round(baseAmount * 0.007);
      const totalAmount = Math.round(baseAmount + adminFee);
      
      console.log('Payment calculation:', {
        baseAmount: baseAmount,
        adminFee: adminFee,
        totalAmount: totalAmount,
        calculation: `${baseAmount} + ${adminFee} = ${totalAmount}`
      });
      
      let payload = {
        amount: totalAmount,
        name: userData.nama_lengkap,
        email: userData.email || `${userData.nomor_wa}@berkaniaga.com`,
        phone: userData.nomor_wa,
        productName: `Pembayaran Cicilan - ${projectName || 'Cicilan'}`,
        orderId: `CIC-${cicilanId}-${Date.now()}`,
        user_id: userData.id
      };

      if (paymentMethod === 'va') {
        endpoint = '/api/payment/create-va';
        payload.paymentChannel = paymentChannel;
      } else if (paymentMethod === 'retail') {
        endpoint = '/api/payment/create-retail-payment';
        payload.paymentChannel = paymentChannel;
      }

      console.log('Final payload being sent:', payload);

      const response = await axios.post(`${API_URL_PROD}${endpoint}`, payload);

      if (response.data.status === 'success') {
        // Navigate to payment detail page
        if (paymentMethod === 'va') {
          navigation.push('PaymentVA', {
            vaData: response.data.data.vaData,
            transactionData: response.data.data.transaction,
            cicilanId: cicilanId,
            originalAmount: baseAmount,
            adminFee: adminFee,
            totalAmount: totalAmount
          });
        } else if (paymentMethod === 'retail') {
          navigation.push('PaymentRetail', {
            paymentData: response.data.data.paymentData,
            transactionData: response.data.data.transaction,
            paymentChannel: paymentChannel,
            cicilanId: cicilanId,
            originalAmount: baseAmount,
            adminFee: adminFee,
            totalAmount: totalAmount
          });
        }
      } else {
        Alert.alert('Error', response.data.message || 'Gagal membuat pembayaran');
      }
    } catch (error) {
      console.error('Payment error:', error.response);
      
      if (error.response?.status === 503) {
        Alert.alert(
          'Layanan Maintenance', 
          'Layanan pembayaran sedang dalam pemeliharaan. Silakan coba beberapa saat lagi.'
        );
      } else {
        Alert.alert(
          'Error', 
          error.response?.data?.message || 'Terjadi kesalahan saat membuat pembayaran'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const getBankIcon = (bank) => {
    const icons = {
      bca: 'bank',
      mandiri: 'bank',
      bni: 'bank',
      bri: 'bank',
      cimb: 'bank'
    };
    return icons[bank] || 'bank';
  };

  const getBankColor = (bank) => {
    const colors = {
      bca: '#003d82',
      mandiri: '#f39c12',
      bni: '#e67e22',
      bri: '#2980b9',
      cimb: '#e74c3c'
    };
    return colors[bank] || '#1EAAA6';
  };

  if (loading && !cicilanData) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1EAAA6" />
        <Text style={styles.loadingText}>Memuat data cicilan...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView>
        <View>
          <ImageBackground source={BackGS} style={{ height: 200 }}>
            <View style={styles.header}>
              <TouchableOpacity 
                style={styles.iconButton} 
                onPress={() => navigation.goBack()}
              >
                <Icon name="arrow-left" size={24} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Pembayaran Cicilan</Text>
              <TouchableOpacity style={styles.iconButton}>
                <Icon name="credit-card" size={24} color="#fff" />
              </TouchableOpacity>
            </View>
          </ImageBackground>

          {/* Payment Summary Card */}
          <Card style={styles.card}>
            {/* Cicilan Info */}
            <View style={styles.summaryContainer}>
              <Text style={styles.summaryTitle}>Detail Pembayaran</Text>
              
              <View style={styles.infoContainer}>
                <Text style={styles.infoText}>Nama Barang:</Text>
                <Text style={styles.infoValue}>{projectName || cicilanData?.nama_barang || 'Cicilan'}</Text>
              </View>
              
              <View style={styles.infoContainer}>
                <Text style={styles.infoText}>Jumlah Cicilan:</Text>
                <Text style={[styles.infoValue, styles.priceText]}>{formatRupiah(amount)}</Text>
              </View>
              
              <View style={styles.infoContainer}>
                <Text style={styles.infoText}>Pembayar:</Text>
                <Text style={styles.infoValue}>{userData.nama_lengkap || 'Unknown'}</Text>
              </View>

              {cicilanData && (
                <>
                  <View style={styles.infoContainer}>
                    <Text style={styles.infoText}>Sisa Cicilan:</Text>
                    <Text style={styles.infoValue}>{cicilanData.cicilan.sisa_cicilan || 0} bulan</Text>
                  </View>
                  
                  <View style={styles.infoContainer}>
                    <Text style={styles.infoText}>Jatuh Tempo:</Text>
                    <Text style={styles.infoValue}>
                      {cicilanData.cicilan.jatuh_tempo_selanjutnya ? 
                        new Date(cicilanData.cicilan.jatuh_tempo_selanjutnya).toLocaleDateString('id-ID') : 
                        '-'
                      }
                    </Text>
                  </View>
                </>
              )}
            </View>

            <View style={styles.divider} />

            {/* Payment Methods */}
            <Text style={styles.sectionTitle}>Pilih Metode Pembayaran</Text>
            
            {/* Virtual Account Section */}
            <Text style={styles.subSectionTitle}>Virtual Account</Text>
            
            {/* BCA VA */}
            <TouchableOpacity 
              style={styles.containerCard} 
              onPress={() => handlePayment('va', 'bca')}
              disabled={loading}
            >
              <View style={[styles.iconContainer, { backgroundColor: '#e3f2fd' }]}>
                <Icon name="bank" size={24} color="#003d82" />
              </View>
              <View style={styles.paymentInfo}>
                <Text style={styles.title}>BCA Virtual Account</Text>
                <Text style={styles.subtitle}>Transfer melalui BCA Mobile atau KlikBCA</Text>
              </View>
              {loading ? (
                <ActivityIndicator size="small" color="#1EAAA6" />
              ) : (
                <Icon name="chevron-right" size={24} color="#A0A0A0" />
              )}
            </TouchableOpacity>

            {/* Mandiri VA */}
            <TouchableOpacity 
              style={styles.containerCard} 
              onPress={() => handlePayment('va', 'mandiri')}
              disabled={loading}
            >
              <View style={[styles.iconContainer, { backgroundColor: '#fff3e0' }]}>
                <Icon name="bank" size={24} color="#f39c12" />
              </View>
              <View style={styles.paymentInfo}>
                <Text style={styles.title}>Mandiri Virtual Account</Text>
                <Text style={styles.subtitle}>Transfer melalui Livin' by Mandiri</Text>
              </View>
              {loading ? (
                <ActivityIndicator size="small" color="#1EAAA6" />
              ) : (
                <Icon name="chevron-right" size={24} color="#A0A0A0" />
              )}
            </TouchableOpacity>

            {/* BNI VA */}
            <TouchableOpacity 
              style={styles.containerCard} 
              onPress={() => handlePayment('va', 'bni')}
              disabled={loading}
            >
              <View style={[styles.iconContainer, { backgroundColor: '#fff3e0' }]}>
                <Icon name="bank" size={24} color="#e67e22" />
              </View>
              <View style={styles.paymentInfo}>
                <Text style={styles.title}>BNI Virtual Account</Text>
                <Text style={styles.subtitle}>Transfer melalui BNI Mobile Banking</Text>
              </View>
              {loading ? (
                <ActivityIndicator size="small" color="#1EAAA6" />
              ) : (
                <Icon name="chevron-right" size={24} color="#A0A0A0" />
              )}
            </TouchableOpacity>

            {/* BRI VA */}
            <TouchableOpacity 
              style={styles.containerCard} 
              onPress={() => handlePayment('va', 'bri')}
              disabled={loading}
            >
              <View style={[styles.iconContainer, { backgroundColor: '#e3f2fd' }]}>
                <Icon name="bank" size={24} color="#2980b9" />
              </View>
              <View style={styles.paymentInfo}>
                <Text style={styles.title}>BRI Virtual Account</Text>
                <Text style={styles.subtitle}>Transfer melalui BRImo</Text>
              </View>
              {loading ? (
                <ActivityIndicator size="small" color="#1EAAA6" />
              ) : (
                <Icon name="chevron-right" size={24} color="#A0A0A0" />
              )}
            </TouchableOpacity>

            <View style={styles.divider} />

            {/* Retail Payment Section */}
            <Text style={styles.subSectionTitle}>Pembayaran Retail</Text>

            {/* Alfamart */}
            <TouchableOpacity 
              style={styles.containerCard} 
              onPress={() => handlePayment('retail', 'alfamart')}
              disabled={loading}
            >
              <View style={styles.iconContainer}>
                <Icon name="store" size={24} color="#1EAAA6" />
              </View>
              <View style={styles.paymentInfo}>
                <Text style={styles.title}>Alfamart</Text>
                <Text style={styles.subtitle}>Bayar di gerai Alfamart terdekat</Text>
              </View>
              {loading ? (
                <ActivityIndicator size="small" color="#1EAAA6" />
              ) : (
                <Icon name="chevron-right" size={24} color="#A0A0A0" />
              )}
            </TouchableOpacity>

            {/* Indomaret */}
            <TouchableOpacity 
              style={styles.containerCard} 
              onPress={() => handlePayment('retail', 'indomaret')}
              disabled={loading}
            >
             <View style={styles.iconContainer}>
               <Icon name="store-outline" size={24} color="#1EAAA6" />
             </View>
             <View style={styles.paymentInfo}>
               <Text style={styles.title}>Indomaret</Text>
               <Text style={styles.subtitle}>Bayar di gerai Indomaret terdekat</Text>
             </View>
             {loading ? (
               <ActivityIndicator size="small" color="#1EAAA6" />
             ) : (
               <Icon name="chevron-right" size={24} color="#A0A0A0" />
             )}
           </TouchableOpacity>

           {/* Payment Note */}
           <View style={styles.noteContainer}>
             <Icon name="information-outline" size={20} color="#666" />
             <Text style={styles.noteText}>
               Biaya admin 0.7% ditambahkan untuk proses pembayaran. 
               Pembayaran akan otomatis dikonfirmasi setelah transaksi berhasil. 
               Pastikan melakukan pembayaran sebelum masa berlaku habis.
             </Text>
           </View>
         </Card>
       </View>
     </ScrollView>
   </View>
 );
};

const styles = StyleSheet.create({
 container: {
   flex: 1,
   backgroundColor: "#F5F5F5",
 },
 loadingContainer: {
   flex: 1,
   justifyContent: 'center',
   alignItems: 'center',
   backgroundColor: "#F5F5F5",
 },
 loadingText: {
   marginTop: 10,
   fontSize: 16,
   color: '#666',
 },
 containerCard: {
   flexDirection: "row",
   alignItems: "center",
   backgroundColor: "#F8F9FA",
   padding: 16,
   borderRadius: 12,
   marginTop: 12,
   borderWidth: 1,
   borderColor: "#E8E8E8",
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
 iconContainer: {
   marginRight: 12,
   backgroundColor: "#F0F9FF",
   padding: 10,
   borderRadius: 8,
 },
 paymentInfo: {
   flex: 1,
 },
 title: {
   fontSize: 16,
   fontWeight: "600",
   color: "#1E1E1E",
   marginBottom: 2,
 },
 subtitle: {
   fontSize: 13,
   color: "#666",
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
   elevation: 2,
   marginTop: -110,
   minHeight: 700,
 },
 summaryContainer: {
   marginBottom: 20,
 },
 summaryTitle: {
   fontSize: 18,
   fontWeight: "bold",
   color: "#1E1E1E",
   marginBottom: 15,
 },
 sectionTitle: {
   fontSize: 16,
   fontWeight: "bold",
   color: "#1E1E1E",
   marginBottom: 10,
 },
 subSectionTitle: {
   fontSize: 14,
   fontWeight: "600",
   color: "#666",
   marginBottom: 8,
   marginTop: 8,
 },
 infoContainer: {
   flexDirection: "row",
   justifyContent: "space-between",
   alignItems: "center",
   paddingVertical: 8,
 },
 infoText: {
   fontSize: 14,
   color: "#666",
 },
 infoValue: {
   fontSize: 14,
   color: "#1E1E1E",
   fontWeight: "500",
 },
 priceText: {
   fontSize: 16,
   fontWeight: "bold",
   color: "#1EAAA6",
 },
 divider: {
   height: 1,
   backgroundColor: "#E8E8E8",
   marginVertical: 20,
 },
 noteContainer: {
   flexDirection: "row",
   backgroundColor: "#F0F9FF",
   padding: 12,
   borderRadius: 8,
   marginTop: 20,
 },
 noteText: {
   flex: 1,
   fontSize: 12,
   color: "#666",
   marginLeft: 8,
   lineHeight: 18,
 },
});

export default PembayaranCicilan;