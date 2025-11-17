import React, { useState, useEffect } from "react";
import { ImageBackground, TextInput, Alert, ActivityIndicator } from "react-native";
import { View, Text, Image, TouchableOpacity, StyleSheet } from "react-native";
import { Card, Button, Divider } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import BackGS from "../../assets/bground.png";
import { ScrollView } from "react-native";
import axios from 'axios';
import { API_URL, API_URL_PROD } from '../../context/APIUrl';
import AsyncStorage from '@react-native-async-storage/async-storage';

const Topup = ({navigation, route}) => {
  const [amount, setAmount] = useState(""); // User input amount
  const [selectedAmount, setSelectedAmount] = useState(null);
  const [loading, setLoading] = useState(false);
  const [paymentMethods, setPaymentMethods] = useState([]);
  
  const {userData, balanceUser} = route.params;

  console.log('bnalanceuser', balanceUser);
  
  // Predefined amounts for quick selection
  const quickAmounts = [
    { label: "50K", value: 50000 },
    { label: "100K", value: 100000 },
    { label: "250K", value: 250000 },
    { label: "500K", value: 500000 },
    { label: "1M", value: 1000000 },
    { label: "2M", value: 2000000 }
  ];

  useEffect(() => {
    fetchPaymentMethods();
  }, []);

  const fetchPaymentMethods = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/balance/payment-methods`);
      if (response.data.status === 'success') {
        setPaymentMethods(response.data.data);
      }
    } catch (error) {
      console.error('Error fetching payment methods:', error);
    }
  };

  const formatRupiah = (value) => {
    if (!value) return "";
    const numberValue = value.toString().replace(/[^0-9]/g, '');
    return `Rp${Number(numberValue).toLocaleString('id-ID')}`;
  };

  const parseRupiah = (text) => {
    return Number(text.replace(/[^0-9]/g, '')) || 0;
  };

  const handleAmountChange = (text) => {
    const numericValue = parseRupiah(text);
    setAmount(numericValue.toString());
    setSelectedAmount(null); // Clear quick selection when typing
  };

  const handleQuickAmount = (value) => {
    setAmount(value.toString());
    setSelectedAmount(value);
  };

  const validateAmount = () => {
    const numAmount = Number(amount);
    
    if (!numAmount || numAmount <= 0) {
      Alert.alert('Error', 'Masukkan jumlah topup yang valid');
      return false;
    }

    if (numAmount < 10000) {
      Alert.alert('Error', 'Minimum topup adalah Rp 10.000');
      return false;
    }

    if (numAmount > 50000000) {
      Alert.alert('Error', 'Maximum topup adalah Rp 50.000.000');
      return false;
    }

    return true;
  };

  // Create topup request using Balance API
  const createTopupRequest = async (paymentMethod) => {
    if (!validateAmount()) return;

    setLoading(true);

    try {
      const numAmount = Number(amount);
      
      const payload = {
        user_id: userData.user_investor?.id || userData.user_investor_id,
        user_type: 'investor',
        amount: numAmount,
        payment_method: paymentMethod,
        notes: `Topup saldo investor - ${userData.user_investor?.nama_lengkap || userData.nama_investor}`
      };

      console.log('Creating topup request:', payload);

      const response = await axios.post(`${API_URL}/api/balance/topup`, payload);

      if (response.data.status === 'success') {
        const topupData = response.data.data;
        
        // Navigate to payment instruction page
        navigation.push('TopupPayment', {
          topupData: topupData,
          userData: userData,
          amount: numAmount
        });
      } else {
        Alert.alert('Error', response.data.message || 'Gagal membuat permintaan topup');
      }
    } catch (error) {
      console.error('Topup error:', error.response?.data || error.message);
      Alert.alert(
        'Error', 
        error.response?.data?.error || 'Terjadi kesalahan saat membuat permintaan topup'
      );
    } finally {
      setLoading(false);
    }
  };

  // Handle iPaymu payment (alternative to Balance API)
// Update the handleiPaymuPayment function in Topup.js

const handleiPaymuPayment = async (paymentMethod, paymentChannel = null) => {
  if (!validateAmount()) return;

  setLoading(true);

  try {
    const numAmount = Number(amount);
    const adminFee = Math.round(numAmount * 0.007); // 0.7% admin fee
    const totalAmount = numAmount + adminFee;

    let endpoint = '';
    let payload = {
      amount: totalAmount,
      name: userData.user_investor?.nama_lengkap || userData.nama_investor,
      email: userData.user_investor?.email || `${userData.user_investor?.nomor_hp}@berkaniaga.com`,
      phone: userData.user_investor?.nomor_hp,
      productName: `Topup Saldo Investor - ${userData.user_investor?.nama_lengkap || userData.nama_investor}`,
      orderId: `TOPUP-${userData.id}-${Date.now()}`,
      user_id: userData.user_investor_id || userData.id,
      topup_amount: numAmount, // Original amount without admin fee
      user_type: 'investor'
    };

    if (paymentMethod === 'va') {
      endpoint = '/api/payment/create-va';
      payload.paymentChannel = paymentChannel;
    } else if (paymentMethod === 'retail') {
      endpoint = '/api/payment/create-retail-payment';
      payload.paymentChannel = paymentChannel;
    }

    console.log('iPaymu payload:', payload);

    const response = await axios.post(`${API_URL_PROD}${endpoint}`, payload);

    if (response.data.status === 'success') {
      // Create pending topup transaction record
      const pendingTopupData = {
        user_id: userData.user_investor_id || userData.id,
        order_id: payload.orderId,
        transaction_id: response.data.data.transaction?.transaction_id || payload.orderId,
        amount: numAmount,
        admin_fee: adminFee,
        total_amount: totalAmount,
        payment_method: paymentMethod,
        payment_channel: paymentChannel,
        va_number: response.data.data.vaData?.vaNumber || null,
        payment_code: response.data.data.paymentData?.paymentCode || null,
        expired_at: response.data.data.vaData?.expired || response.data.data.paymentData?.expired || null
      };

      // Save pending transaction
      try {
        await axios.post(`${API_URL}/api/topup/pending`, pendingTopupData);
        console.log('Pending topup transaction saved successfully');
      } catch (pendingError) {
        console.error('Error saving pending topup:', pendingError);
        // Continue with the flow even if saving pending transaction fails
      }

      if (paymentMethod === 'va') {
        navigation.push('TopupVA', {
          vaData: response.data.data.vaData,
          transactionData: response.data.data.transaction,
          originalAmount: numAmount,
          adminFee: adminFee,
          totalAmount: totalAmount,
          isTopup: true,
          userData: userData
        });
      } else if (paymentMethod === 'retail') {
        // navigation.push('PaymentRetail', {
        //   paymentData: response.data.data.paymentData,
        //   transactionData: response.data.data.transaction,
        //   paymentChannel: paymentChannel,
        //   originalAmount: numAmount,
        //   adminFee: adminFee,
        //   totalAmount: totalAmount,
        //   isTopup: true,
        //   userData: userData
        // });
        alert('Sedang dalam Pemeliharaan')
      }
    } else {
      Alert.alert('Error', response.data.message || 'Gagal membuat pembayaran');
    }
  } catch (error) {
    console.error('iPaymu payment error:', error.response?.data || error.message);
    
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

  return (
    <View style={styles.container}>
      <ScrollView>
        <View>
          <ImageBackground source={BackGS} style={{ height: 200 }}>
            <View style={styles.header}>
              <TouchableOpacity style={styles.iconButton} onPress={() => navigation.goBack()}>
                <Icon name="arrow-left" size={24} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Topup Saldo</Text>
              <TouchableOpacity style={styles.iconButton}>
                <Icon name="wallet" size={24} color="#fff" />
              </TouchableOpacity>
            </View>
          </ImageBackground>

          {/* Topup Card */}
          <Card style={styles.card}>
            {/* Current Balance Info */}
            <View style={styles.balanceContainer}>
              <Text style={styles.balanceLabel}>Saldo Saat Ini</Text>
              <Text style={styles.balanceValue}>
                {formatRupiah(balanceUser.current_balance)}
              </Text>
              <Text style={styles.balanceAvailable}>
                Tersedia: {formatRupiah(balanceUser?.available_balance || 0)}
              </Text>
            </View>

            <View style={styles.divider} />

            {/* Amount Input Section */}
            <View style={styles.amountSection}>
              <Text style={styles.sectionTitle}>Masukkan Jumlah Topup</Text>
              
              <TextInput
                style={styles.amountInput}
                placeholder="Rp 0"
                value={formatRupiah(amount)}
                onChangeText={handleAmountChange}
                keyboardType="numeric"
                maxLength={15}
              />

              {/* Quick Amount Buttons */}
              <View style={styles.quickAmountContainer}>
                {quickAmounts.map((item, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.quickAmountButton,
                      selectedAmount === item.value && styles.selectedQuickAmount
                    ]}
                    onPress={() => handleQuickAmount(item.value)}
                  >
                    <Text style={[
                      styles.quickAmountText,
                      selectedAmount === item.value && styles.selectedQuickAmountText
                    ]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.noteContainer}>
                <Icon name="information-outline" size={16} color="#666" />
                <Text style={styles.noteText}>
                  Minimum topup Rp 10.000, Maximum Rp 50.000.000
                </Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Payment Methods */}
            <Text style={styles.sectionTitle}>Pilih Metode Pembayaran</Text>
            
            {/* Bank Transfer Section (Balance API) */}
            {/* <Text style={styles.subSectionTitle}>Transfer Bank</Text>
            
            {paymentMethods.filter(pm => pm.method_type === 'bank_transfer').map((method, index) => (
              <TouchableOpacity 
                key={index}
                style={styles.containerCard} 
                onPress={() => createTopupRequest(method.method_code)}
                disabled={loading}
              >
                <View style={styles.iconContainer}>
                  <Icon name="bank" size={24} color="#1EAAA6" />
                </View>
                <View style={styles.paymentInfo}>
                  <Text style={styles.title}>{method.method_name}</Text>
                  <Text style={styles.subtitle}>
                    {method.instructions || 'Transfer manual ke rekening'}
                  </Text>
                  <Text style={styles.feeText}>
                    Admin fee: {formatRupiah(method.admin_fee_amount)}
                  </Text>
                </View>
                {loading ? (
                  <ActivityIndicator size="small" color="#1EAAA6" />
                ) : (
                  <Icon name="chevron-right" size={24} color="#A0A0A0" />
                )}
              </TouchableOpacity>
            ))} */}

            <View style={styles.divider} />

            {/* Virtual Account Section (iPaymu) */}
            <Text style={styles.subSectionTitle}>Virtual Account (Otomatis)</Text>
            
            {/* BCA VA */}
            <TouchableOpacity 
              style={styles.containerCard} 
              onPress={() => handleiPaymuPayment('va', 'bca')}
              disabled={loading}
            >
              <View style={[styles.iconContainer, { backgroundColor: '#e3f2fd' }]}>
                <Icon name="bank" size={24} color="#003d82" />
              </View>
              <View style={styles.paymentInfo}>
                <Text style={styles.title}>BCA Virtual Account</Text>
                <Text style={styles.subtitle}>Transfer melalui BCA Mobile atau KlikBCA</Text>
                <Text style={styles.feeText}>Admin fee: 0.7%</Text>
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
              onPress={() => handleiPaymuPayment('va', 'mandiri')}
              disabled={loading}
            >
              <View style={[styles.iconContainer, { backgroundColor: '#fff3e0' }]}>
                <Icon name="bank" size={24} color="#f39c12" />
              </View>
              <View style={styles.paymentInfo}>
                <Text style={styles.title}>Mandiri Virtual Account</Text>
                <Text style={styles.subtitle}>Transfer melalui Livin' by Mandiri</Text>
                <Text style={styles.feeText}>Admin fee: 0.7%</Text>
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
              onPress={() => handleiPaymuPayment('va', 'bni')}
              disabled={loading}
            >
              <View style={[styles.iconContainer, { backgroundColor: '#fff3e0' }]}>
                <Icon name="bank" size={24} color="#e67e22" />
              </View>
              <View style={styles.paymentInfo}>
                <Text style={styles.title}>BNI Virtual Account</Text>
                <Text style={styles.subtitle}>Transfer melalui BNI Mobile Banking</Text>
                <Text style={styles.feeText}>Admin fee: 0.7%</Text>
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
              onPress={() => handleiPaymuPayment('va', 'bri')}
              disabled={loading}
            >
              <View style={[styles.iconContainer, { backgroundColor: '#e3f2fd' }]}>
                <Icon name="bank" size={24} color="#2980b9" />
              </View>
              <View style={styles.paymentInfo}>
                <Text style={styles.title}>BRI Virtual Account</Text>
                <Text style={styles.subtitle}>Transfer melalui BRImo</Text>
                <Text style={styles.feeText}>Admin fee: 0.7%</Text>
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
              onPress={() => handleiPaymuPayment('retail', 'alfamart')}
              disabled={loading}
            >
              <View style={styles.iconContainer}>
                <Icon name="store" size={24} color="#1EAAA6" />
              </View>
              <View style={styles.paymentInfo}>
                <Text style={styles.title}>Alfamart</Text>
                <Text style={styles.subtitle}>Bayar di gerai Alfamart terdekat</Text>
                <Text style={styles.feeText}>Admin fee: 0.7%</Text>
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
              onPress={() => handleiPaymuPayment('retail', 'indomaret')}
              disabled={loading}
            >
              <View style={styles.iconContainer}>
                <Icon name="store-outline" size={24} color="#1EAAA6" />
              </View>
              <View style={styles.paymentInfo}>
                <Text style={styles.title}>Indomaret</Text>
                <Text style={styles.subtitle}>Bayar di gerai Indomaret terdekat</Text>
                <Text style={styles.feeText}>Admin fee: 0.7%</Text>
              </View>
              {loading ? (
                <ActivityIndicator size="small" color="#1EAAA6" />
              ) : (
                <Icon name="chevron-right" size={24} color="#A0A0A0" />
              )}
            </TouchableOpacity>

            {/* Footer Note */}
            <View style={styles.footerNoteContainer}>
              <Icon name="shield-check" size={20} color="#4CAF50" />
              <Text style={styles.footerNoteText}>
                Semua transaksi aman dan terenkripsi. Saldo akan otomatis bertambah setelah pembayaran dikonfirmasi.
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
    elevation: 2,
    marginTop: -110,
    minHeight: 700,
  },
  
  // Balance Section
  balanceContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  balanceLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  balanceValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1EAAA6',
    marginBottom: 5,
  },
  balanceAvailable: {
    fontSize: 12,
    color: '#666',
  },

  // Amount Input Section
  amountSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1E1E1E",
    marginBottom: 15,
  },
  subSectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#666",
    marginBottom: 10,
    marginTop: 10,
  },
  amountInput: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    borderBottomWidth: 2,
    borderBottomColor: '#1EAAA6',
    paddingVertical: 15,
    marginBottom: 20,
    color: '#1EAAA6',
  },
  
  // Quick Amount Buttons
  quickAmountContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  quickAmountButton: {
    backgroundColor: '#F8F9FA',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E8E8E8',
    minWidth: '30%',
    alignItems: 'center',
  },
  selectedQuickAmount: {
    backgroundColor: '#1EAAA6',
    borderColor: '#1EAAA6',
  },
  quickAmountText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  selectedQuickAmountText: {
    color: '#fff',
  },

  // Payment Methods
  containerCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8F9FA",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E8E8E8",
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
    marginBottom: 2,
  },
  feeText: {
    fontSize: 12,
    color: '#1EAAA6',
    fontWeight: '500',
  },

  // Dividers and Notes
  divider: {
    height: 1,
    backgroundColor: "#E8E8E8",
    marginVertical: 20,
  },
  noteContainer: {
    flexDirection: "row",
    alignItems: 'center',
    backgroundColor: "#F0F9FF",
    padding: 12,
    borderRadius: 8,
    marginTop: 10,
  },
  noteText: {
    flex: 1,
    fontSize: 12,
    color: "#666",
    marginLeft: 8,
  },
  footerNoteContainer: {
    flexDirection: "row",
    backgroundColor: "#F1F8E9",
    padding: 15,
    borderRadius: 10,
    marginTop: 20,
    alignItems: 'center',
  },
  footerNoteText: {
    flex: 1,
    fontSize: 13,
    color: "#4CAF50",
    marginLeft: 10,
    lineHeight: 18,
  },
});

export default Topup;