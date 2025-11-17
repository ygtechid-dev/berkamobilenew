import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ImageBackground, Clipboard } from 'react-native';
import { Card, Button } from 'react-native-paper';
import { ScrollView } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import axios from 'axios';
import { API_URL, API_URL_PROD } from '../../context/APIUrl';
import BackGS from "../../assets/bground.png";

const TopupVA = ({ navigation, route }) => {
  const { 
    vaData, 
    transactionData, 
    originalAmount, 
    adminFee, 
    totalAmount,
    isTopup = false,
    userData,
    cicilanId = null
  } = route.params;

  console.log('====================================');
  console.log('vadddsss', userData);
  console.log('====================================');
  
  const [timeLeft, setTimeLeft] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState('pending');
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    // Setup countdown timer
    if (vaData.expired) {
      const updateTimer = () => {
        const now = new Date().getTime();
        const expiry = new Date(vaData.expired).getTime();
        const difference = expiry - now;

        if (difference > 0) {
          const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
          const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((difference % (1000 * 60)) / 1000);
          
          setTimeLeft(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
        } else {
          setTimeLeft('Expired');
        }
      };

      updateTimer();
      const timer = setInterval(updateTimer, 1000);
      return () => clearInterval(timer);
    }

    // Auto check payment status every 30 seconds
    const statusTimer = setInterval(() => {
      if (paymentStatus === 'pending') {
        checkPaymentStatus();
      }
    }, 30000);

    return () => clearInterval(statusTimer);
  }, [vaData.expired, paymentStatus]);

  const formatRupiah = (value) => {
    return `Rp${Number(value).toLocaleString('id-ID')}`;
  };

  const copyToClipboard = (text, label) => {
    Clipboard.setString(text);
    Alert.alert('Copied!', `${label} telah disalin ke clipboard`);
  };

  const getBankIcon = (channel) => {
    const icons = {
      bca: 'bank',
      mandiri: 'bank',
      bni: 'bank',
      bri: 'bank',
      cimb: 'bank'
    };
    return icons[channel] || 'bank';
  };

  const getBankColor = (channel) => {
    const colors = {
      bca: '#003d82',
      mandiri: '#f39c12',
      bni: '#e67e22',
      bri: '#2980b9',
      cimb: '#e74c3c'
    };
    return colors[channel] || '#1EAAA6';
  };

  const getBankName = (channel) => {
    const names = {
      bca: 'BCA',
      mandiri: 'Mandiri',
      bni: 'BNI',
      bri: 'BRI',
      cimb: 'CIMB Niaga'
    };
    return names[channel];
  };

  const getPaymentInstructions = (channel) => {
    const instructions = {
      bca: [
        'Buka aplikasi BCA Mobile atau KlikBCA',
        'Pilih menu Transfer > Virtual Account Billing',
        'Masukkan nomor Virtual Account',
        'Masukkan jumlah pembayaran yang sesuai',
        'Konfirmasi pembayaran'
      ],
      mandiri: [
        'Buka aplikasi Livin\' by Mandiri',
        'Pilih menu Bayar > Virtual Account',
        'Masukkan nomor Virtual Account',
        'Masukkan jumlah pembayaran yang sesuai',
        'Konfirmasi pembayaran'
      ],
      bni: [
        'Buka aplikasi BNI Mobile Banking',
        'Pilih menu Transfer > Virtual Account Billing',
        'Masukkan nomor Virtual Account',
        'Masukkan jumlah pembayaran yang sesuai',
        'Konfirmasi pembayaran'
      ],
      bri: [
        'Buka aplikasi BRImo',
        'Pilih menu Transfer > Virtual Account',
        'Masukkan nomor Virtual Account',
        'Masukkan jumlah pembayaran yang sesuai',
        'Konfirmasi pembayaran'
      ]
    };
    return instructions[channel] || [
      'Buka aplikasi mobile banking',
      'Pilih menu Virtual Account',
      'Masukkan nomor Virtual Account',
      'Masukkan jumlah pembayaran yang sesuai',
      'Konfirmasi pembayaran'
    ];
  };

 const processSuccessfulPayment = async () => {
  try {
    console.log('====================================');
    console.log('usdat', userData);
    console.log('====================================');
    
    if (isTopup) {
      // For topup, create a topup request and auto-approve it
      const topupRequestData = {
        user_id: userData.user_investor_id,
        user_type: userData.user_investor ? "investor" : 'nasabah',
        amount: originalAmount,
        payment_method: "bni",
        notes: `Virtual Account Payment - ${vaData.No}`,
        auto_approve: true
      };

      console.log('====================================');
      console.log('topupreqdata', topupRequestData);
      console.log('====================================');

      // Create topup request
      const topupResponse = await axios.post(`${API_URL_PROD}/api/topup`, topupRequestData);
      
      if (topupResponse.data.status === 'success') {
        const topupId = topupResponse.data.data.id;
        
        // Auto-approve the topup
        const approveResponse = await axios.post(
          `${API_URL_PROD}/api/admin/topup/${topupId}/process`,
          {
            action: 'approve',
            admin_notes: 'Auto-approved via Virtual Account payment',
            verified_by: 'system'
          }
        );

        if (approveResponse.data.status === 'success') {
          console.log('Topup processed successfully');
          
          console.log('====================================');
          console.log('trxdata', transactionData);
          console.log('====================================');
          // Update pending transaction status to 'success'
          try {
            await axios.put(`${API_URL_PROD}/api/topup/pending/${transactionData.transaction_id}`, {
              status: 'success',
              notes: `Payment completed via Virtual Account - ${vaData.No}`
            });
            console.log('Pending transaction status updated to success');
          return true;

          } catch (statusError) {
            console.error('Error updating pending transaction status:', statusError.response);

          return false;

            // Don't fail the whole process if status update fails
          }
          
        }
      }
    } else {
      alert('Processing cicilan payment...');
      
      // For cicilan payment, use the correct API endpoint structure
      const cicilanPaymentData = {
        jumlah_bayar: originalAmount,
        tanggal_bayar: new Date().toISOString().split('T')[0],
        metode_pembayaran: 'virtual_account',
        keterangan: `Virtual Account Payment - ${vaData.No}`,
        transaction_id: vaData.No
      };

      // Call the existing cicilan payment API using the correct endpoint
      const cicilanResponse = await axios.post(
        `${API_URL_PROD}/api/cicilan/${cicilanId}/payment`,
        cicilanPaymentData
      );

      if (cicilanResponse.data.message === 'Payment recorded successfully') {
        console.log('Cicilan payment processed successfully');
        
        // Update pending transaction status to 'success' for cicilan payments too
        try {
          await axios.put(`${API_URL_PROD}/api/topup/pending/${transactionData.order_id}`, {
            status: 'success',
            notes: `Cicilan payment completed via Virtual Account - ${vaData.No} for cicilan ID: ${cicilanId}`
          });
          console.log('Pending cicilan transaction status updated to success');
        } catch (statusError) {
          console.error('Error updating pending cicilan transaction status:', statusError);
          // Don't fail the whole process if status update fails
        }
        
        return true;
      }
    }
  } catch (error) {
    console.error('Error processing successful payment:', error);
    
    // Update pending transaction status to 'failed' if processing fails
    try {
      await axios.put(`${API_URL_PROD}/api/topup/pending/${transactionData.order_id}`, {
        status: 'failed',
        notes: `Payment processing failed: ${error.message}`
      });
      console.log('Pending transaction status updated to failed');
    } catch (statusError) {
      console.error('Error updating failed transaction status:', statusError);
    }
    
    if (error.response) {
      console.error('Response data:', error.response.data);
      console.error('Response status:', error.response.status);
    }
    return false;
  }
  return false;
};

  const checkPaymentStatus = async () => {
    setChecking(true);
    try {
      // First check the payment gateway status
      const statusResponse = await axios.post(`${API_URL_PROD}/api/payment/check-status`, {
        transactionId: transactionData.order_id
      });
      
      console.log('rrsss', statusResponse.data);
      
      if (statusResponse.data) {
        const paymentData = statusResponse.data.data.paymentStatus.PaidStatus;
        
        console.log('paids', paymentData);
        
        // Check if payment is settled
        if (paymentData === 'settlement' || paymentData === 'paid') {
          setPaymentStatus('success');
          
          // Process the successful payment (update balance or cicilan)
          const processed = await processSuccessfulPayment();
          
          if (processed) {
            Alert.alert(
              'Pembayaran Berhasil!',
              isTopup 
                ? 'Saldo Anda telah bertambah. Terima kasih!'
                : 'Cicilan Anda telah terbayar. Terima kasih!',
              [
                {
                  text: 'OK',
                  onPress: () => navigation.navigate('Home')
                }
              ]
            );
          } else {
            Alert.alert(
              'Pembayaran Diterima',
              'Pembayaran telah diterima, namun sedang diproses. Silakan tunggu beberapa saat.',
              [
                {
                  text: 'OK',
                  onPress: () => navigation.navigate('Home')
                }
              ]
            );
          }
        } else if (paymentData === 'failed' || paymentData === 'cancelled') {
          setPaymentStatus('failed');
          Alert.alert('Pembayaran Gagal', 'Pembayaran tidak dapat diproses. Silakan coba lagi.');
        } else if (paymentData === 'unpaid') {
          // Payment still pending, no action needed
          console.log('Payment still pending');
          alert('Pembayaran anda belum kami Terima')
        }
      }
    } catch (error) {
      console.error('Error checking payment status:', error.response);
      alert('gagal')
      // If there's an error with the payment gateway, you might want to
      // implement a fallback or retry mechanism
      if (error.response && error.response.status === 404) {
        // Transaction not found, might be too new or invalid
        console.log('Transaction not found in payment gateway');
      }
    } finally {
      setChecking(false);
    }
  };

  const formatExpiry = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('id-ID', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView>
        <ImageBackground source={BackGS} style={{ height: 200 }}>
          <View style={styles.header}>
            <TouchableOpacity style={styles.iconButton} onPress={() => navigation.goBack()}>
              <Icon name="arrow-left" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Virtual Account</Text>
            <TouchableOpacity style={styles.iconButton} onPress={checkPaymentStatus}>
              <Icon name={checking ? "loading" : "refresh"} size={24} color="#fff" />
            </TouchableOpacity>
          </View>
        </ImageBackground>

        <Card style={styles.card}>
          {/* Timer Section */}
          {timeLeft && timeLeft !== 'Expired' && paymentStatus === 'pending' && (
            <View style={styles.timerContainer}>
              <Icon name="timer" size={20} color="#FF6B35" />
              <Text style={styles.timerText}>Selesaikan pembayaran dalam:</Text>
              <Text style={styles.timerValue}>{timeLeft}</Text>
            </View>
          )}

          {timeLeft === 'Expired' && (
            <View style={styles.expiredContainer}>
              <Icon name="clock-alert" size={24} color="#FF5252" />
              <Text style={styles.expiredText}>Waktu pembayaran telah habis</Text>
              <Button 
                mode="contained" 
                style={styles.newRequestButton}
                onPress={() => navigation.goBack()}
              >
                Buat Pembayaran Baru
              </Button>
            </View>
          )}

          {/* Payment Status */}
          {paymentStatus === 'success' && (
            <View style={styles.successContainer}>
              <Icon name="check-circle" size={48} color="#4CAF50" />
              <Text style={styles.successTitle}>Pembayaran Berhasil!</Text>
              <Text style={styles.successText}>
                {isTopup 
                  ? 'Saldo Anda telah ditambahkan ke akun'
                  : 'Cicilan Anda telah terbayar'
                }
              </Text>
            </View>
          )}

          {paymentStatus === 'failed' && (
            <View style={styles.failedContainer}>
              <Icon name="close-circle" size={48} color="#FF5252" />
              <Text style={styles.failedTitle}>Pembayaran Gagal</Text>
              <Text style={styles.failedText}>
                Pembayaran tidak dapat diproses. Silakan coba lagi.
              </Text>
            </View>
          )}

          {/* Bank Info */}
          <View style={styles.bankContainer}>
            <View style={[styles.bankHeader, { backgroundColor: getBankColor(vaData.Channel) }]}>
              <Icon name={getBankIcon(vaData.Channel)} size={32} color="#fff" />
              <Text style={styles.bankTitle}>{getBankName(vaData.Channel)} Virtual Account</Text>
            </View>

            <View style={styles.vaInfoContainer}>
              <View style={styles.vaRow}>
                <Text style={styles.vaLabel}>Nomor VA:</Text>
                <TouchableOpacity onPress={() => copyToClipboard(vaData.vaNumber, 'Nomor Virtual Account')}>
                  <View style={styles.copyableField}>
                    <Text style={styles.vaNumber}>{vaData.vaNumber}</Text>
                    <Icon name="content-copy" size={18} color="#1EAAA6" />
                  </View>
                </TouchableOpacity>
              </View>

              <View style={styles.vaRow}>
                <Text style={styles.vaLabel}>Jumlah Pembayaran:</Text>
                <TouchableOpacity onPress={() => copyToClipboard(totalAmount.toString(), 'Jumlah Pembayaran')}>
                  <View style={styles.copyableField}>
                    <Text style={styles.vaAmount}>{formatRupiah(totalAmount)}</Text>
                    <Icon name="content-copy" size={18} color="#1EAAA6" />
                  </View>
                </TouchableOpacity>
              </View>

              <View style={styles.vaRow}>
                <Text style={styles.vaLabel}>Berlaku sampai:</Text>
                <Text style={styles.vaExpiry}>{formatExpiry(vaData.expired)}</Text>
              </View>
            </View>
          </View>

          {/* Payment Details */}
          <View style={styles.detailsContainer}>
            <Text style={styles.sectionTitle}>Detail Pembayaran</Text>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>
                {isTopup ? 'Jumlah Topup:' : 'Jumlah Cicilan:'}
              </Text>
              <Text style={styles.detailValue}>{formatRupiah(originalAmount)}</Text>
            </View>

            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Biaya Admin:</Text>
              <Text style={styles.detailValue}>{formatRupiah(adminFee)}</Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.detailRow}>
              <Text style={styles.totalLabel}>Total Pembayaran:</Text>
              <Text style={styles.totalValue}>{formatRupiah(totalAmount)}</Text>
            </View>
          </View>

          {/* Instructions */}
          {paymentStatus === 'pending' && (
            <View style={styles.instructionsContainer}>
              <Text style={styles.sectionTitle}>Cara Pembayaran</Text>
              
              {getPaymentInstructions(vaData.Channel).map((instruction, index) => (
                <View key={index} style={styles.step}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>{index + 1}</Text>
                  </View>
                  <Text style={styles.stepText}>{instruction}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Check Payment Button */}
          {paymentStatus === 'pending' && (
            <Button
              mode="contained"
              style={styles.checkButton}
              onPress={checkPaymentStatus}
              loading={checking}
              disabled={checking}
            >
              {checking ? 'Mengecek Status...' : 'Cek Status Pembayaran'}
            </Button>
          )}

          {/* Important Notes */}
          <View style={styles.notesContainer}>
            <Text style={styles.notesTitle}>Penting:</Text>
            <View style={styles.noteItem}>
              <Icon name="alert-circle-outline" size={16} color="#FF6B35" />
              <Text style={styles.noteText}>
                Pastikan jumlah pembayaran sesuai dengan yang tertera ({formatRupiah(totalAmount)})
              </Text>
            </View>
            <View style={styles.noteItem}>
              <Icon name="clock-outline" size={16} color="#FF6B35" />
              <Text style={styles.noteText}>
                Pembayaran akan otomatis dikonfirmasi setelah berhasil
              </Text>
            </View>
            <View style={styles.noteItem}>
              <Icon name="check-circle-outline" size={16} color="#4CAF50" />
              <Text style={styles.noteText}>
                {isTopup 
                  ? 'Saldo akan langsung bertambah setelah pembayaran berhasil'
                  : 'Status cicilan akan otomatis terupdate setelah pembayaran'
                }
              </Text>
            </View>
          </View>

          {/* Support */}
          <TouchableOpacity style={styles.supportButton}>
            <Icon name="headset" size={20} color="#1EAAA6" />
            <Text style={styles.supportText}>Butuh bantuan? Hubungi Customer Service</Text>
          </TouchableOpacity>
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

  // Timer Section
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF3E0',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  timerText: {
    fontSize: 14,
    color: '#FF6B35',
    marginLeft: 8,
    marginRight: 8,
  },
  timerValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF6B35',
  },
  expiredContainer: {
    alignItems: 'center',
    backgroundColor: '#FFEBEE',
    padding: 20,
    borderRadius: 10,
    marginBottom: 20,
  },
  expiredText: {
    fontSize: 16,
    color: '#FF5252',
    marginVertical: 10,
    textAlign: 'center',
  },
  newRequestButton: {
    backgroundColor: '#FF5252',
    marginTop: 10,
  },

  // Status Containers
  successContainer: {
    alignItems: 'center',
    backgroundColor: '#E8F5E8',
    padding: 20,
    borderRadius: 10,
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginTop: 10,
    marginBottom: 5,
  },
  successText: {
    fontSize: 14,
    color: '#4CAF50',
    textAlign: 'center',
  },
  failedContainer: {
    alignItems: 'center',
    backgroundColor: '#FFEBEE',
    padding: 20,
    borderRadius: 10,
    marginBottom: 20,
  },
  failedTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF5252',
    marginTop: 10,
    marginBottom: 5,
  },
  failedText: {
    fontSize: 14,
    color: '#FF5252',
    textAlign: 'center',
  },

  // Bank Container
  bankContainer: {
    marginBottom: 25,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E8E8E8',
  },
  bankHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  bankTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginLeft: 12,
  },
  vaInfoContainer: {
    padding: 20,
    backgroundColor: '#F8F9FA',
  },
  vaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  vaLabel: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  vaNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E1E1E',
    letterSpacing: 1,
  },
  vaAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1EAAA6',
  },
  vaExpiry: {
    fontSize: 14,
    color: '#1E1E1E',
    textAlign: 'right',
    flex: 1,
  },

  // Copyable Fields
  copyableField: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1EAAA6',
  },

  // Payment Details
  detailsContainer: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E1E1E',
    marginBottom: 15,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
  },
  detailValue: {
    fontSize: 14,
    color: '#1E1E1E',
    fontWeight: '500',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1E1E1E',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1EAAA6',
  },
  divider: {
    height: 1,
    backgroundColor: '#E8E8E8',
    marginVertical: 10,
  },

  // Instructions
  instructionsContainer: {
    marginBottom: 25,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#1EAAA6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  stepNumberText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  stepText: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    lineHeight: 20,
  },

  // Check Button
  checkButton: {
    backgroundColor: '#1EAAA6',
    borderRadius: 10,
    paddingVertical: 5,
    marginBottom: 25,
  },

  // Notes Section
  notesContainer: {
    backgroundColor: '#FFF8E1',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  notesTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#F57C00',
    marginBottom: 10,
  },
  noteItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  noteText: {
    flex: 1,
    fontSize: 13,
    color: '#666',
    marginLeft: 8,
    lineHeight: 18,
  },

  // Support
  supportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0F9FF',
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1EAAA6',
  },
  supportText: {
    fontSize: 14,
    color: '#1EAAA6',
    fontWeight: '500',
    marginLeft: 8,
  },
});

export default TopupVA;