import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ImageBackground } from "react-native";
import { Card } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import { ScrollView } from "react-native";
import Clipboard from '@react-native-clipboard/clipboard';
import axios from 'axios';
import { API_URL_PROD } from '../../context/APIUrl';
import BackGS from "../../assets/bground.png";

const PaymentRetail = ({ navigation, route }) => {
  const [loading, setLoading] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState('pending');
  const [countdown, setCountdown] = useState('');
  const [countdownInterval, setCountdownInterval] = useState(null);
  const [statusInterval, setStatusInterval] = useState(null);
  
  const { 
    paymentData, 
    transactionData, 
    paymentChannel, 
    cicilanId, 
    originalAmount, 
    adminFee, 
    totalAmount 
  } = route.params || {};

  useEffect(() => {
    console.log('PaymentRetail mounted with data:', {
      paymentData,
      transactionData,
      paymentChannel
    });

    // Start countdown timer
    if (paymentData?.expired) {
      const interval = startCountdown(paymentData.expired);
      setCountdownInterval(interval);
    }
    
    // Start checking payment status
    const statusCheckInterval = setInterval(() => {
      checkPaymentStatus();
    }, 15000); // Check every 15 seconds
    
    setStatusInterval(statusCheckInterval);

    // Cleanup on unmount
    return () => {
      if (countdownInterval) clearInterval(countdownInterval);
      if (statusInterval) clearInterval(statusInterval);
      if (statusCheckInterval) clearInterval(statusCheckInterval);
    };
  }, []);

  const startCountdown = (expiredTime) => {
    const updateCountdown = () => {
      try {
        const now = new Date().getTime();
        const expiry = new Date(expiredTime).getTime();
        const difference = expiry - now;

        if (difference > 0) {
          const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
          const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((difference % (1000 * 60)) / 1000);

          setCountdown(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
        } else {
          setCountdown('EXPIRED');
        }
      } catch (error) {
        console.error('Countdown error:', error);
        setCountdown('--:--:--');
      }
    };

    updateCountdown();
    return setInterval(updateCountdown, 1000);
  };

  const checkPaymentStatus = async () => {
    try {
      if (!transactionData?.transaction_id) {
        console.log('No transaction ID available');
        return;
      }

      console.log('Checking payment status for:', transactionData.transaction_id);

      const response = await axios.post(`${API_URL_PROD}/api/payment/check-status`, {
        transactionId: transactionData.transaction_id
      });

      console.log('Payment status response:', response.data);

      if (response.data.status === 'success') {
        const status = response.data.data.paymentStatus.Status;
        
        if (status === 'berhasil' || status === 'success') {
          setPaymentStatus('success');
          // Clear intervals when payment is successful
          if (countdownInterval) clearInterval(countdownInterval);
          if (statusInterval) clearInterval(statusInterval);
          
          Alert.alert(
            'Pembayaran Berhasil!',
            'Pembayaran cicilan Anda telah berhasil diproses.',
            [
              {
                text: 'OK',
                onPress: () => navigation.navigate('CicilanDetail', { cicilanId })
              }
            ]
          );
        } else if (status === 'gagal' || status === 'failed') {
          setPaymentStatus('failed');
          Alert.alert('Pembayaran Gagal', 'Pembayaran tidak berhasil diproses.');
        }
      }
    } catch (error) {
      console.error('Error checking payment status:', error);
    }
  };

  const formatRupiah = (amount) => {
    if (!amount) return 'Rp0';
    return `Rp${Number(amount).toLocaleString('id-ID')}`;
  };

  const copyToClipboard = async (text) => {
    try {
      if (!text) {
        Alert.alert('Error', 'Tidak ada kode untuk disalin');
        return;
      }
      
      Clipboard.setString(text);
      Alert.alert('Berhasil', 'Kode pembayaran telah disalin');
    } catch (error) {
      console.error('Copy error:', error);
      Alert.alert('Error', 'Gagal menyalin kode pembayaran');
    }
  };

  const handleRefresh = () => {
    setLoading(true);
    checkPaymentStatus();
    setTimeout(() => setLoading(false), 1000);
  };

  const getStoreIcon = (channel) => {
    if (!channel) return 'store';
    
    switch (channel.toLowerCase()) {
      case 'alfamart':
      case 'alfa':
        return 'store';
      case 'indomaret':
        return 'store-outline';
      default:
        return 'store';
    }
  };

  const getStoreName = (channel) => {
    if (!channel) return 'Retail';
    
    switch (channel.toLowerCase()) {
      case 'alfamart':
      case 'alfa':
        return 'Alfamart';
      case 'indomaret':
        return 'Indomaret';
      default:
        return channel.toUpperCase();
    }
  };

  const getInstructions = (channel) => {
    const storeName = getStoreName(channel);
    return [
      `Kunjungi gerai ${storeName} terdekat`,
      'Berikan kode pembayaran kepada kasir',
      `Sebutkan "Bayar ${storeName}" atau "Top Up"`,
      'Kasir akan memproses pembayaran',
      'Simpan struk pembayaran sebagai bukti',
      'Pembayaran akan otomatis dikonfirmasi'
    ];
  };

  // Fallback values
  const displayPaymentCode = paymentData?.paymentCode || paymentData?.PaymentNo || 'Tidak tersedia';
  const displayTotal = paymentData?.total || totalAmount || 0;

  return (
    <View style={styles.container}>
      <ScrollView>
        <ImageBackground source={BackGS} style={{ height: 200 }}>
          <View style={styles.header}>
            <TouchableOpacity 
              style={styles.iconButton} 
              onPress={() => navigation.goBack()}
            >
              <Icon name="arrow-left" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Pembayaran {getStoreName(paymentChannel)}</Text>
            <TouchableOpacity style={styles.iconButton} onPress={handleRefresh}>
              <Icon name="refresh" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
        </ImageBackground>

        <Card style={styles.card}>
          {/* Status Badge */}
          <View style={styles.statusContainer}>
            <View style={[styles.statusBadge, styles[`${paymentStatus}Badge`]]}>
              <Icon 
                name={paymentStatus === 'success' ? 'check-circle' : paymentStatus === 'failed' ? 'close-circle' : 'clock-outline'} 
                size={16} 
                color="#fff" 
              />
              <Text style={styles.statusText}>
                {paymentStatus === 'success' ? 'Berhasil' : paymentStatus === 'failed' ? 'Gagal' : 'Menunggu Pembayaran'}
              </Text>
            </View>
          </View>

          {/* Payment Code */}
          <View style={styles.paymentCodeContainer}>
            <Icon name={getStoreIcon(paymentChannel)} size={40} color="#1EAAA6" />
            <Text style={styles.storeTitle}>Pembayaran {getStoreName(paymentChannel)}</Text>
            
            <View style={styles.codeWrapper}>
              <Text style={styles.codeLabel}>Kode Pembayaran</Text>
              <View style={styles.codeContainer}>
                <Text style={styles.codeText}>{displayPaymentCode}</Text>
                <TouchableOpacity 
                  style={styles.copyButton}
                  onPress={() => copyToClipboard(displayPaymentCode)}
                >
                  <Icon name="content-copy" size={20} color="#1EAAA6" />
                </TouchableOpacity>
              </View>
            </View>

            <Text style={styles.codeSubtitle}>
              Berikan kode ini kepada kasir {getStoreName(paymentChannel)}
            </Text>
          </View>

          {/* Countdown Timer */}
          {countdown && countdown !== 'EXPIRED' && countdown !== '--:--:--' && (
            <View style={styles.countdownContainer}>
              <Icon name="timer-outline" size={20} color="#FF6B6B" />
              <Text style={styles.countdownText}>Berlaku hingga: {countdown}</Text>
            </View>
          )}

          {countdown === 'EXPIRED' && (
            <View style={styles.expiredContainer}>
              <Icon name="alert-circle" size={20} color="#FF6B6B" />
              <Text style={styles.expiredText}>Kode pembayaran sudah kedaluwarsa</Text>
            </View>
          )}

          {/* Payment Details */}
          <View style={styles.detailsContainer}>
            <Text style={styles.detailsTitle}>Detail Pembayaran</Text>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Transaction ID:</Text>
              <TouchableOpacity 
                style={styles.copyTextButton}
                onPress={() => copyToClipboard(transactionData?.transaction_id || '')}
              >
                <Text style={styles.detailValue} numberOfLines={1}>
                  {transactionData?.transaction_id || '-'}
                </Text>
                <Icon name="content-copy" size={14} color="#1EAAA6" />
              </TouchableOpacity>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Order ID:</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                {transactionData?.order_id || '-'}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Nama Pembayar:</Text>
              <Text style={styles.detailValue} numberOfLines={1}>
                {transactionData?.buyer_name || '-'}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Produk:</Text>
              <Text style={styles.detailValue} numberOfLines={2}>
                {transactionData?.product_name || '-'}
              </Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Metode Pembayaran:</Text>
              <Text style={styles.detailValue}>{getStoreName(paymentChannel)}</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Jumlah Cicilan:</Text>
              <Text style={styles.detailValue}>{formatRupiah(originalAmount)}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Biaya Admin (0.7%):</Text>
              <Text style={styles.detailValue}>{formatRupiah(adminFee)}</Text>
            </View>

            {paymentData?.fee && paymentData.fee > 0 && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Biaya {getStoreName(paymentChannel)}:</Text>
                <Text style={styles.detailValue}>{formatRupiah(paymentData.fee)}</Text>
              </View>
            )}

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Pembayaran:</Text>
              <Text style={styles.totalValue}>{formatRupiah(displayTotal)}</Text>
            </View>
          </View>

          {/* Instructions */}
          <View style={styles.instructionsContainer}>
            <Text style={styles.instructionsTitle}>Cara Pembayaran:</Text>
            {getInstructions(paymentChannel).map((instruction, index) => (
              <View key={index} style={styles.instructionItem}>
                <Icon name={`numeric-${index + 1}-circle`} size={20} color="#1EAAA6" />
                <Text style={styles.instructionText}>{instruction}</Text>
              </View>
            ))}
          </View>

          {/* Important Notes */}
          <View style={styles.notesContainer}>
            <Text style={styles.notesTitle}>Penting untuk Diperhatikan:</Text>
            <View style={styles.noteItem}>
              <Icon name="alert-circle-outline" size={16} color="#FF9500" />
              <Text style={styles.noteText}>
                Pastikan menyebutkan kode pembayaran dengan benar kepada kasir
              </Text>
            </View>
            <View style={styles.noteItem}>
              <Icon name="clock-outline" size={16} color="#FF9500" />
              <Text style={styles.noteText}>
                Pembayaran harus dilakukan sebelum masa berlaku habis
              </Text>
            </View>
            <View style={styles.noteItem}>
              <Icon name="receipt" size={16} color="#FF9500" />
              <Text style={styles.noteText}>
                Simpan struk pembayaran sebagai bukti transaksi
              </Text>
            </View>
            <View style={styles.noteItem}>
              <Icon name="check-circle-outline" size={16} color="#FF9500" />
              <Text style={styles.noteText}>
                Pembayaran akan otomatis dikonfirmasi dalam 5-10 menit
              </Text>
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionContainer}>
            <TouchableOpacity 
              style={[styles.actionButton, styles.checkButton]}
              onPress={handleRefresh}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Icon name="refresh" size={20} color="#fff" />
              )}
              <Text style={styles.actionButtonText}>Cek Status</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.actionButton, styles.copyCodeButton]}
              onPress={() => copyToClipboard(displayPaymentCode)}
            >
              <Icon name="content-copy" size={20} color="#1EAAA6" />
              <Text style={styles.copyCodeButtonText}>Salin Kode</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity 
            style={[styles.actionButton, styles.backButton]}
            onPress={() => navigation.goBack()}
          >
            <Icon name="arrow-left" size={20} color="#1EAAA6" />
            <Text style={styles.backButtonText}>Kembali</Text>
          </TouchableOpacity>

          {/* Store Locator */}
          <View style={styles.locatorContainer}>
            <Icon name="map-marker-outline" size={16} color="#1EAAA6" />
            <Text style={styles.locatorText}>
              Cari gerai {getStoreName(paymentChannel)} terdekat di aplikasi atau website resmi
            </Text>
          </View>

          {/* Support */}
          <View style={styles.supportContainer}>
            <Icon name="help-circle-outline" size={16} color="#666" />
            <Text style={styles.supportText}>
              Butuh bantuan? Hubungi customer service kami
            </Text>
          </View>
        </Card>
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
        marginTop: 10,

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
    textAlign: 'center',
    flex: 1,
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
  statusContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  pendingBadge: {
    backgroundColor: '#FF9500',
  },
  successBadge: {
    backgroundColor: '#34C759',
  },
  failedBadge: {
    backgroundColor: '#FF3B30',
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  paymentCodeContainer: {
    alignItems: 'center',
    marginBottom: 20,
    padding: 20,
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
  },
  storeTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1E1E1E',
    marginTop: 10,
    marginBottom: 20,
    textAlign: 'center',
  },
  codeWrapper: {
    width: '100%',
    alignItems: 'center',
  },
  codeLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  codeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#1EAAA6',
    borderStyle: 'dashed',
    marginBottom: 10,
    gap: 10,
    minWidth: 200,
  },
  codeText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1EAAA6',
    letterSpacing: 1,
    flex: 1,
    textAlign: 'center',
  },
  copyButton: {
    padding: 5,
  },
  codeSubtitle: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    maxWidth: 250,
    lineHeight: 16,
  },
  countdownContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF5F5',
    padding: 10,
    borderRadius: 8,
    marginBottom: 20,
    gap: 8,
  },
  countdownText: {
    fontSize: 14,
    color: '#FF6B6B',
    fontWeight: '600',
  },
  expiredContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF5F5',
    padding: 10,
    borderRadius: 8,
    marginBottom: 20,
    gap: 8,
  },
  expiredText: {
    fontSize: 14,
    color: '#FF6B6B',
    fontWeight: '600',
  },
  detailsContainer: {
    marginBottom: 20,
  },
  detailsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E1E1E',
    marginBottom: 15,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 8,
    minHeight: 24,
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
    flex: 1,
    marginRight: 10,
  },
  detailValue: {
    fontSize: 14,
    color: '#1E1E1E',
    fontWeight: '500',
    maxWidth: 150,
    textAlign: 'right',
    flexShrink: 1,
  },
  copyTextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: 150,
  },
  divider: {
    height: 1,
    backgroundColor: '#E8E8E8',
    marginVertical: 15,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E8E8E8',
    marginTop: 5,
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E1E1E',
  },
  totalValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1EAAA6',
  },
  instructionsContainer: {
    marginBottom: 20,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E1E1E',
    marginBottom: 15,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 12,
  },
  instructionText: {
    fontSize: 14,
    color: '#666',
    flex: 1,
    lineHeight: 20,
  },
  notesContainer: {
    marginBottom: 20,
    backgroundColor: '#FFF9E6',
    padding: 15,
    borderRadius: 8,
  },
  notesTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E1E1E',
    marginBottom: 12,
  },
  noteItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    gap: 8,
  },
  noteText: {
    fontSize: 12,
    color: '#666',
    flex: 1,
    lineHeight: 16,
  },
  actionContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
    minHeight: 44,
  },
  checkButton: {
    backgroundColor: '#1EAAA6',
  },
  copyCodeButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#1EAAA6',
  },
  backButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#1EAAA6',
    marginBottom: 20,
    flex: 0,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  copyCodeButtonText: {
    color: '#1EAAA6',
    fontSize: 14,
    fontWeight: '600',
  },
  backButtonText: {
    color: '#1EAAA6',
    fontSize: 14,
    fontWeight: '600',
  },
  locatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    marginBottom: 10,
  },
  locatorText: {
    fontSize: 12,
    color: '#1EAAA6',
    textAlign: 'center',
    flex: 1,
  },
  supportContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#E8E8E8',
  },
  supportText: {
    fontSize: 12,
    color: '#666',
  },
});

export default PaymentRetail;