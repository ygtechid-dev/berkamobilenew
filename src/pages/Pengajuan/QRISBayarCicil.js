import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, ScrollView, Image, Clipboard, ToastAndroid } from 'react-native';
import axios from 'axios';
import { API_URL } from '../../context/APIUrl';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const QRISBayarCicil = ({ navigation, route }) => {
  const [loading, setLoading] = useState(false);
  const [qrisData, setQrisData] = useState(null);   
  const [error, setError] = useState(null);
  const [userData, setUserData] = useState(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const { dataParams } = route.params;
  
  console.log('Payment params:', dataParams);
  
  // Function to copy QR String to clipboard
  const copyQRStringToClipboard = () => {
    if (qrisData && qrisData.qr_string) {
      Clipboard.setString(qrisData.qr_string);
      ToastAndroid.show('QRIS code disalin!', ToastAndroid.SHORT);
    }
  };
  
  // Get user data
  const getDataUser = async () => {
    setLoading(true);
    try {
      const notelp = await AsyncStorage.getItem('@phone');
      
      if (!notelp) {
        setError('Data pengguna tidak ditemukan. Silakan login kembali.');
        setLoading(false);
        return;
      }
      
      const res = await axios.get(`${API_URL}/api/kreditur/${notelp}`);
      console.log('User data:', res.data);
      setUserData(res.data);
      
      // Check user status, if pending, set isVerifying to true
      if (res.data.status === 'pending') {
        setIsVerifying(true);
        setLoading(false);
        return; // Return early if status pending
      } else {
        setIsVerifying(false);
      }
      
      // Create QRIS after getting user data
      await createQRIS(res.data);
      
    } catch (err) {
      setLoading(false);
      console.log('Error getting user data:', err.response?.data);
      setError('Terjadi kesalahan saat mengambil data pengguna. Silakan coba lagi.');
    }
  };

  // Function to create QRIS payment
  const createQRIS = async (userData) => {
    setError(null);
    setLoading(true);
    
    try {
      if (!userData || !userData.id) {
        throw new Error('Data pengguna tidak lengkap');
      }
      
      // Data to send to backend
      const paymentData = {
        amount: dataParams.amount,
        name: userData.nama_lengkap || 'Customer',
        email: userData.email || '',
        phone: userData.nomor_login || '',
        productName: `BayarCicilan - ${dataParams.itemId} - ${dataParams.angsuran_ke} - ${userData.id}`,
        orderId: `INV-${Date.now()}`,
        user_id: userData.id || null
      };
      
      // Request to your Express.js API
      const response = await axios.post(
        `${API_URL}/payment/create-qris`, 
        paymentData
      );
      
      if (response.data.status === 'success') {
        setQrisData({
          ...response.data.data.qrisData,
          qr_string: response.data.data.qrisData.QrString,
          transaction_id: response.data.data.qrisData.TransactionId,
          reference_id: response.data.data.qrisData.ReferenceId,
          status: response.data.data.qrisData.Status || 'pending',
          expired: response.data.data.qrisData.Expired,
          amount: dataParams.amount
        });
      } else {
        setError(response.data.message || 'Gagal membuat QRIS');
      }
    } catch (err) {
      console.error('Error creating QRIS:', err.response?.data || err.message);
      setError('Terjadi kesalahan saat membuat QRIS. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };
  
  // Check payment status
  const checkPaymentStatus = async () => {
    if (!qrisData || !qrisData.transaction_id) return;
    
    setLoading(true);
    
    try {
      const response = await axios.post(
        `${API_URL}/payment/check-status`,
        { transactionId: qrisData.transaction_id }
      );
      
      if (response.data.status === 'success') {
        const status = response.data.data.paymentStatus;
        console.log('Payment status:', status);
        
        // Check if status has PaidStatus property
        const paidStatus = status.PaidStatus || status;
        console.log('Paid status:', paidStatus);
        
        if (paidStatus === 'paid' || paidStatus === 'berhasil' || paidStatus === 'success') {
          // Payment successful - update payment status
          try {
            // Update payment status based on payment type (partial or full)
            await updatePaymentStatus();
            
            // Show success message
            Alert.alert(
              'Pembayaran Berhasil',
              dataParams.isPartial 
                ? 'Pembayaran sebagian berhasil! Sisa pembayaran akan diupdate.'
                : 'Terima kasih, pembayaran cicilan Anda telah berhasil!',
              [{ text: 'OK', onPress: () => navigation.goBack() }]
            );
          } catch (updateError) {
            console.error('Error updating payment status:', updateError);
            
            // Show error but acknowledge payment was successful
            Alert.alert(
              'Pembayaran Berhasil',
              'Pembayaran Anda berhasil, tetapi terjadi masalah saat memperbarui status. Silakan hubungi customer service.',
              [{ text: 'OK', onPress: () => navigation.goBack() }]
            );
          }
        } else {
          // Payment not successful yet
          Alert.alert(
            'Status Pembayaran', 
            `Status pembayaran: ${paidStatus}. Silakan selesaikan pembayaran Anda.`
          );
        }
      } else {
        Alert.alert('Error', response.data.message || 'Gagal memeriksa status pembayaran.');
      }
    } catch (err) {
      console.error('Error checking payment status:', err);
      Alert.alert('Error', 'Gagal memeriksa status pembayaran. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };
  
  // Function to update payment status
  const updatePaymentStatus = async () => {
    try {
      // Prepare the request data based on payment type
      const paymentData = {
        status_pembayaran: 'paid',
      };
      
      // If this is a partial payment
      if (dataParams.isPartial) {
        paymentData.is_partial = true;
        paymentData.jumlah_dibayarkan = dataParams.amount;
        paymentData.keterangan = 'Pembayaran sebagian via QRIS';
      } 
      // If this is a bulk payment
      else if (dataParams.bulk_payment_ids && dataParams.bulk_payment_ids.length > 0) {
        paymentData.bulk_payment_ids = dataParams.bulk_payment_ids;
        paymentData.keterangan = 'Pembayaran sekaligus via QRIS';
      }
      // Regular full payment
      else {
        paymentData.keterangan = 'Pembayaran penuh via QRIS';
      }
      
      // Call the API to update payment status
      // Use the new endpoint for single payment
      const response = await axios.patch(
        `${API_URL}/paymentscicilan/${dataParams.paymentId}`, 
        paymentData
      );
      
      console.log('Payment status update response:', response.data);
      
      if (response.data.status !== 'success') {
        throw new Error(response.data.message || 'Gagal memperbarui status pembayaran');
      }
      
      return true;
    } catch (error) {
      console.error('Error updating payment status:', error);
      throw error;
    }
  };
  
  // Helper function to format currency
  const formatRupiah = (number) => {
    return new Intl.NumberFormat('id-ID').format(number);
  };
  
  // Call getDataUser when component mounts
  useFocusEffect(
    useCallback(() => {
      getDataUser();
      return () => {
        // Cleanup if needed
      };
    }, [])
  );
  
  // Render QR code
  const renderQRCode = () => {
    if (!qrisData || !qrisData.qr_string) return null;
    
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(qrisData.qr_string)}`;
    
    return (
      <View style={styles.qrImageContainer}>
        <Image
          source={{ uri: qrUrl }}
          style={styles.qrImage}
          resizeMode="contain"
        />
        <TouchableOpacity
          style={styles.copyButton}
          onPress={copyQRStringToClipboard}
        >
          <Text style={styles.copyButtonText}>Salin QRIS Code</Text>
        </TouchableOpacity>
      </View>
    );
  };
  
  // Show payment type info
  const renderPaymentTypeInfo = () => {
    if (!dataParams) return null;
    
    if (dataParams.isPartial) {
      return (
        <View style={styles.paymentTypeContainer}>
          <Text style={styles.paymentTypeText}>Pembayaran Sebagian</Text>
          <Text style={styles.paymentTypeDetail}>
            {`Total tagihan: Rp ${formatRupiah(dataParams.fullAmount || 0)}`}
          </Text>
          <Text style={styles.paymentTypeDetail}>
            {`Jumlah dibayarkan: Rp ${formatRupiah(dataParams.amount || 0)}`}
          </Text>
          <Text style={styles.paymentTypeDetail}>
            {`Sisa tagihan: Rp ${formatRupiah((dataParams.fullAmount || 0) - (dataParams.amount || 0))}`}
          </Text>
        </View>
      );
    } else if (dataParams.bulk_payment_ids && dataParams.bulk_payment_ids.length > 0) {
      return (
        <View style={styles.paymentTypeContainer}>
          <Text style={styles.paymentTypeText}>Pembayaran Sekaligus</Text>
          <Text style={styles.paymentTypeDetail}>
            {`Jumlah tagihan: ${dataParams.bulk_payment_ids.length} angsuran`}
          </Text>
          <Text style={styles.paymentTypeDetail}>
            {`Total pembayaran: Rp ${formatRupiah(dataParams.amount || 0)}`}
          </Text>
        </View>
      );
    }
    
    return null;
  };
  
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Text style={styles.title}>Pembayaran QRIS</Text>
      
      {loading && !qrisData && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#14A49C" />
          <Text style={styles.loadingText}>Membuat QRIS...</Text>
        </View>
      )}
      
      {error && (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryButton} onPress={getDataUser}>
            <Text style={styles.retryButtonText}>Coba Lagi</Text>
          </TouchableOpacity>
        </View>
      )}
      
      {qrisData && (
        <View style={styles.qrisContainer}>
          {renderPaymentTypeInfo()}
          
          <Text style={styles.amountText}>
            Total Pembayaran: Rp {formatRupiah(qrisData.amount)}
          </Text>
          
          {renderQRCode()}
          
          <Text style={styles.instructionText}>
            Scan QRIS dengan aplikasi e-wallet atau mobile banking Anda
          </Text>
          
          <View style={styles.infoContainer}>
            <Text style={styles.infoLabel}>ID Transaksi</Text>
            <Text style={styles.infoValue}>{qrisData.transaction_id}</Text>
            
            <Text style={styles.infoLabel}>Referensi</Text>
            <Text style={styles.infoValue}>{qrisData.reference_id || '-'}</Text>
            
            <Text style={styles.infoLabel}>Status</Text>
            <Text style={styles.infoValue}>{qrisData.status || 'pending'}</Text>
            
            <Text style={styles.infoLabel}>Kadaluarsa</Text>
            <Text style={styles.infoValue}>{qrisData.expired ? new Date(qrisData.expired).toLocaleString('id-ID') : '-'}</Text>
          </View>
          
          <TouchableOpacity 
            style={styles.refreshButton} 
            onPress={checkPaymentStatus}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.refreshButtonText}>Cek Status Pembayaran</Text>
            )}
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.cancelButton} 
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.cancelButtonText}>Kembali</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 30,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#212529',
    textAlign: 'center',
  },
  loadingContainer: {
    height: 400,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6C757D',
  },
  errorContainer: {
    height: 400,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#DC3545',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#14A49C',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  qrisContainer: {
    alignItems: 'center',
    padding: 8,
  },
  paymentTypeContainer: {
    width: '100%',
    backgroundColor: '#E6F7F6',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#14A49C',
  },
  paymentTypeText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#14A49C',
    marginBottom: 8,
  },
  paymentTypeDetail: {
    fontSize: 14,
    color: '#495057',
    marginBottom: 4,
  },
  amountText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#212529',
  },
  qrImageContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 280,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DDE2E5',
    padding: 15,
    marginBottom: 20,
  },
  qrImage: {
    width: 250,
    height: 250,
  },
  copyButton: {
    marginTop: 10,
    backgroundColor: '#E9ECEF',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 4,
  },
  copyButtonText: {
    color: '#495057',
    fontSize: 14,
  },
  instructionText: {
    fontSize: 14,
    color: '#6C757D',
    marginBottom: 20,
    textAlign: 'center',
  },
  infoContainer: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  infoLabel: {
    fontSize: 14,
    color: '#6C757D',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    color: '#212529',
    marginBottom: 16,
    fontWeight: '500',
  },
  refreshButton: {
    backgroundColor: '#14A49C',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  refreshButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cancelButton: {
    backgroundColor: '#F8F9FA',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    width: '100%',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CED4DA',
  },
  cancelButtonText: {
    color: '#6C757D',
    fontSize: 16,
  },
});

export default QRISBayarCicil;