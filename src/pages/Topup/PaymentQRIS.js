import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ImageBackground } from "react-native";
import { Card } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import QRCodeSVG from 'react-native-qrcode-generator';
import { ScrollView } from "react-native";
import Clipboard from '@react-native-clipboard/clipboard';
import axios from 'axios';
import { API_URL_PROD } from '../../context/APIUrl';
import BackGS from "../../assets/bground.png";

const PaymentQRIS = ({ navigation, route }) => {
  const [loading, setLoading] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState('pending');
  const [countdown, setCountdown] = useState('');
  const [qrString, setQrString] = useState('');
  const [countdownInterval, setCountdownInterval] = useState(null);
  const [statusInterval, setStatusInterval] = useState(null);
  
  const { 
    qrisData, 
    transactionData, 
    cicilanId, 
    originalAmount, 
    adminFee, 
    totalAmount 
  } = route.params || {};

  useEffect(() => {
    console.log('PaymentQRIS mounted with data:', { qrisData, transactionData });

    // Set QR String from iPaymu response
    if (qrisData?.QrString) {
      setQrString(qrisData.QrString);
      console.log('QR String:', qrisData.QrString);
    }
    
    // Start countdown timer
    if (qrisData?.Expired) {
      const interval = startCountdown(qrisData.Expired);
      setCountdownInterval(interval);
    }
    
    // Start checking payment status
    const statusCheckInterval = setInterval(() => {
      checkPaymentStatus();
    }, 10000); // Check every 10 seconds
    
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
        Alert.alert('Error', 'Tidak ada teks untuk disalin');
        return;
      }
      
      Clipboard.setString(text);
      Alert.alert('Berhasil', 'Transaction ID telah disalin');
    } catch (error) {
      console.error('Copy error:', error);
      Alert.alert('Error', 'Gagal menyalin teks');
    }
  };

  const handleRefresh = () => {
    setLoading(true);
    checkPaymentStatus();
    setTimeout(() => setLoading(false), 1000);
  };

  // Fallback values
  const displayTotal = totalAmount || 0;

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
            <Text style={styles.headerTitle}>Pembayaran QRIS</Text>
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

          {/* QR Code */}
          <View style={styles.qrContainer}>
            <Text style={styles.qrTitle}>Scan QR Code untuk Pembayaran</Text>
            <View style={styles.qrWrapper}>
              {qrString ? (
                <View style={styles.qrCodeContainer}>
                  <QRCodeSVG
                    value={qrString}
                    size={280}
                    backgroundColor="#ffffff"
                    color="black"
                  />
                </View>
              ) : (
                <View style={styles.qrPlaceholder}>
                  <ActivityIndicator size="large" color="#1EAAA6" />
                  <Text style={styles.qrPlaceholderText}>Memuat QR Code...</Text>
                </View>
              )}
            </View>
            <Text style={styles.qrSubtitle}>
              Gunakan aplikasi mobile banking atau e-wallet yang mendukung QRIS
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
              <Text style={styles.expiredText}>Kode QR sudah kedaluwarsa</Text>
            </View>
          )}

          {/* Payment Details */}
          <View style={styles.detailsContainer}>
            <Text style={styles.detailsTitle}>Detail Pembayaran</Text>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Transaction ID:</Text>
              <TouchableOpacity 
                style={styles.copyButton}
                onPress={() => copyToClipboard(transactionData?.transaction_id || '')}
              >
                <Text style={styles.detailValue} numberOfLines={1}>
                  {transactionData?.transaction_id || '-'}
                </Text>
                <Icon name="content-copy" size={16} color="#1EAAA6" />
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

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Jumlah Cicilan:</Text>
              <Text style={styles.detailValue}>{formatRupiah(originalAmount)}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Biaya Admin (0.7%):</Text>
              <Text style={styles.detailValue}>{formatRupiah(adminFee)}</Text>
            </View>

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Pembayaran:</Text>
              <Text style={styles.totalValue}>{formatRupiah(displayTotal)}</Text>
            </View>
          </View>

          {/* Instructions */}
          <View style={styles.instructionsContainer}>
            <Text style={styles.instructionsTitle}>Cara Pembayaran:</Text>
            <View style={styles.instructionItem}>
              <Icon name="numeric-1-circle" size={20} color="#1EAAA6" />
              <Text style={styles.instructionText}>Buka aplikasi mobile banking atau e-wallet Anda</Text>
            </View>
            <View style={styles.instructionItem}>
              <Icon name="numeric-2-circle" size={20} color="#1EAAA6" />
              <Text style={styles.instructionText}>Pilih menu "Bayar" atau "Transfer"</Text>
            </View>
            <View style={styles.instructionItem}>
              <Icon name="numeric-3-circle" size={20} color="#1EAAA6" />
              <Text style={styles.instructionText}>Scan QR Code di atas</Text>
            </View>
            <View style={styles.instructionItem}>
              <Icon name="numeric-4-circle" size={20} color="#1EAAA6" />
              <Text style={styles.instructionText}>Konfirmasi pembayaran</Text>
            </View>
            <View style={styles.instructionItem}>
              <Icon name="numeric-5-circle" size={20} color="#1EAAA6" />
              <Text style={styles.instructionText}>Pembayaran akan otomatis dikonfirmasi</Text>
            </View>
          </View>

          {/* QR String for debugging (optional) */}
          {qrString && (
            <View style={styles.qrStringContainer}>
              <Text style={styles.qrStringLabel}>QR String:</Text>
              <TouchableOpacity 
                style={styles.qrStringButton}
                onPress={() => copyToClipboard(qrString)}
              >
                <Text style={styles.qrStringText} numberOfLines={2}>
                  {qrString}
                </Text>
                <Icon name="content-copy" size={14} color="#1EAAA6" />
              </TouchableOpacity>
            </View>
          )}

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
              style={[styles.actionButton, styles.backButton]}
              onPress={() => navigation.goBack()}
            >
              <Icon name="arrow-left" size={20} color="#1EAAA6" />
              <Text style={styles.backButtonText}>Kembali</Text>
            </TouchableOpacity>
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
    marginTop: 40,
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
  qrContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  qrTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E1E1E',
    marginBottom: 15,
    textAlign: 'center',
  },
  qrWrapper: {
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    marginBottom: 15,
    minWidth: 320,
    minHeight: 320,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qrCodeContainer: {
    padding: 10,
    backgroundColor: 'yellow',
    borderRadius: 8,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  qrPlaceholder: {
    width: 280,
    height: 280,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
  },
  qrPlaceholderText: {
    marginTop: 10,
    fontSize: 12,
    color: '#666',
  },
  qrSubtitle: {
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
  copyButton: {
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
  qrStringContainer: {
    marginBottom: 20,
    padding: 12,
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
  },
  qrStringLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  qrStringButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qrStringText: {
    fontSize: 11,
    color: '#1E1E1E',
    fontFamily: 'monospace',
    flex: 1,
  },
  actionContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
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
  backButton: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#1EAAA6',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  backButtonText: {
    color: '#1EAAA6',
    fontSize: 14,
    fontWeight: '600',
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

export default PaymentQRIS;