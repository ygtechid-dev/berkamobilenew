import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet, ImageBackground, ScrollView, ActivityIndicator, Alert } from "react-native";
import { Card, Button, Modal, Portal, Provider, Checkbox, TextInput } from "react-native-paper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import axios from "axios";
import { API_URL } from "../../context/APIUrl";

const banks = [
  { name: "Bank BCA" },
  { name: "Bank BSI" },
  { name: "Bank Mandiri" },
  { name: "Bank BNI" },
  { name: "Bank BRI" },
];

const DetailCicilan = ({ navigation, route }) => {
  const { itemId } = route.params || {};
  
  const [selectedBank, setSelectedBank] = useState(null);
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cicilan, setCicilan] = useState(null);
  const [payments, setPayments] = useState([]);
  const [selectedPayments, setSelectedPayments] = useState([]);
  const [bulkPaymentMode, setBulkPaymentMode] = useState(false);
  const [totalSelectedAmount, setTotalSelectedAmount] = useState(0);
  
  // State variables for partial payment
  const [showPartialPaymentModal, setShowPartialPaymentModal] = useState(false);
  const [partialPaymentAmount, setPartialPaymentAmount] = useState('');
  const [selectedPaymentId, setSelectedPaymentId] = useState(null);
  const [selectedPaymentDetails, setSelectedPaymentDetails] = useState(null);
  const [partialPaymentError, setPartialPaymentError] = useState('');

  // Format currency to Rupiah
  const formatRupiah = (value) => {
    return `Rp ${Math.round(Number(value)).toLocaleString('id-ID')}`;
  };

  // Format date from ISO to Indonesian format
  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    const options = { day: 'numeric', month: 'long', year: 'numeric' };
    return date.toLocaleDateString('id-ID', options);
  };

  // Function to get installment details and payments
  const fetchCicilanDetail = async () => {
    setLoading(true);
    setError(null);
    
    try {
      if (!itemId) {
        setError('ID cicilan tidak ditemukan');
        setLoading(false);
        return;
      }
      
      // Add console logs for debugging
      console.log('Fetching data for itemId:', itemId);
      
      // First fetch the installment details
      const installmentResponse = await axios.get(`${API_URL}/installments/${itemId}`);
      console.log('Installment response:', installmentResponse.data.data);
      
      if (installmentResponse.data.data) {
        setCicilan(installmentResponse.data.data);
        
        // Then fetch payments
        const paymentsResponse = await axios.get(`${API_URL}/installments/${itemId}/payments`);
        console.log('Payments response:', paymentsResponse.data);
        
        if (paymentsResponse.data && Array.isArray(paymentsResponse.data)) {
          // Direct array response format
          const mappedPayments = paymentsResponse.data.map(payment => ({
            id: payment.id,
            angsuran_ke: payment.angsuran_ke,
            amount: payment.jumlah_pembayaran,
            dueDate: payment.jatuh_tempo,
            formattedDueDate: payment.formatted?.jatuh_tempo,
            formattedAmount: payment.formatted?.jumlah_pembayaran,
            status: payment.status_pembayaran,
            sisa_pembayaran: payment.sisa_pembayaran || 0,
            tanggal_pembayaran: payment.tanggal_pembayaran
          }));
          console.log('Mapped payments:', mappedPayments);
          setPayments(mappedPayments);
        } else if (paymentsResponse.data.data && Array.isArray(paymentsResponse.data.data)) {
          // Alternative response format with nested data property
          const mappedPayments = paymentsResponse.data.data.map(payment => ({
            id: payment.id,
            angsuran_ke: payment.angsuran_ke,
            amount: payment.jumlah_pembayaran,
            dueDate: payment.jatuh_tempo,
            formattedDueDate: payment.formatted?.jatuh_tempo,
            formattedAmount: payment.formatted?.jumlah_pembayaran,
            status: payment.status_pembayaran,
            sisa_pembayaran: payment.sisa_pembayaran || 0,
            tanggal_pembayaran: payment.tanggal_pembayaran
          }));
          console.log('Mapped payments (nested):', mappedPayments);
          setPayments(mappedPayments);
        } else {
          console.log('No payment data found in response:', paymentsResponse.data);
          setPayments([]);
        }
      } else {
        console.error('Installment data not found:', installmentResponse.data);
        setError('Data cicilan tidak ditemukan');
      }
    } catch (error) {
      console.error('Error fetching installment details:', error.response || error);
      setError('Gagal memuat data cicilan. Silakan coba lagi.');
    } finally {
      setLoading(false);
    }
  };
  
  // Process full payment for a specific installment
  const processPayment = (paymentId) => {
    // Find the payment details by ID
    const payment = payments.find(p => p.id === paymentId);
    
    // For payments that have partial payments already
    const paymentAmount = payment.status === 'partial' ? payment.sisa_pembayaran : payment.amount;
    
    navigation.push('PembayaranCicilan', { 
      itemId: cicilan.id,
      paymentId: paymentId,
      angsuran_ke: payment.angsuran_ke,
      amount: paymentAmount,
      dueDate: payment.dueDate,
      // If this is a payment for remaining balance after partial payment
      isPartial: payment.status === 'partial',
      fullAmount: payment.amount
    });
  };

  // Toggle bulk payment mode
  const toggleBulkPaymentMode = () => {
    setBulkPaymentMode(!bulkPaymentMode);
    setSelectedPayments([]);
    setTotalSelectedAmount(0);
  };

  // Handle checkbox selection for bulk payments
  const togglePaymentSelection = (paymentId) => {
    const payment = payments.find(p => p.id === paymentId);
    
    // For partial payments, we need to use the remaining amount
    const paymentAmount = payment.status === 'partial' ? payment.sisa_pembayaran : payment.amount;
    
    if (selectedPayments.includes(paymentId)) {
      // Remove from selection
      setSelectedPayments(selectedPayments.filter(id => id !== paymentId));
      setTotalSelectedAmount(prevTotal => prevTotal - paymentAmount);
    } else {
      // Add to selection
      setSelectedPayments([...selectedPayments, paymentId]);
      setTotalSelectedAmount(prevTotal => prevTotal + paymentAmount);
    }
  };

  // Process multiple payments
  const processBulkPayment = () => {
    if (selectedPayments.length === 0) return;
    
    // Extract payment IDs for the API
    const paymentIds = selectedPayments;
    
    // Get payment details for display purposes
    const selectedPaymentDetails = selectedPayments.map(paymentId => {
      const payment = payments.find(p => p.id === paymentId);
      // Use remaining amount for partial payments
      const paymentAmount = payment.status === 'partial' ? payment.sisa_pembayaran : payment.amount;
      
      return {
        paymentId: paymentId,
        angsuran_ke: payment.angsuran_ke,
        amount: paymentAmount,
        dueDate: payment.dueDate
      };
    });
    
    // Navigate to bulk payment screen with required data
    navigation.push('PembayaranMultiCicilan', {
      itemId: cicilan.id,
      payments: selectedPaymentDetails,
      totalAmount: totalSelectedAmount,
      bulk_payment_ids: paymentIds // Include payment IDs array for API
    });
  };

  // Handle partial payment
  const handlePartialPayment = (paymentId) => {
    const payment = payments.find(p => p.id === paymentId);
    
    // Reset state
    setPartialPaymentError('');
    setSelectedPaymentId(paymentId);
    setSelectedPaymentDetails(payment);
    setPartialPaymentAmount('');
    setShowPartialPaymentModal(true);
  };

  // Process partial payment
  const processPartialPayment = () => {
    if (!partialPaymentAmount) {
      setPartialPaymentError('Silakan masukkan jumlah pembayaran');
      return;
    }

    // Extract numeric value from formatted input
    const numericValue = partialPaymentAmount.replace(/[^\d]/g, '');
    const amount = parseFloat(numericValue);
    
    if (amount <= 0) {
      setPartialPaymentError('Jumlah pembayaran harus lebih dari 0');
      return;
    }
    
    // Use remaining amount if this is a payment that's already partially paid
    const paymentAmount = selectedPaymentDetails.status === 'partial' 
      ? selectedPaymentDetails.sisa_pembayaran 
      : selectedPaymentDetails.amount;
    
    if (amount > paymentAmount) {
      setPartialPaymentError(`Jumlah melebihi nilai tagihan (${formatRupiah(paymentAmount)})`);
      return;
    }
    
    if (amount === paymentAmount) {
      // If the amount is equal to the full payment, treat it as a full payment
      Alert.alert(
        'Pembayaran Penuh',
        'Jumlah yang dimasukkan sama dengan total tagihan. Lanjutkan pembayaran penuh?',
        [
          {
            text: 'Batal',
            style: 'cancel'
          },
          {
            text: 'Lanjutkan',
            onPress: () => {
              processPayment(selectedPaymentId);
              setShowPartialPaymentModal(false);
            }
          }
        ]
      );
      return;
    }

    // Navigate to payment screen with partial payment details
    navigation.push('PembayaranCicilan', { 
      itemId: cicilan.id,
      paymentId: selectedPaymentId,
      angsuran_ke: selectedPaymentDetails.angsuran_ke,
      amount: amount, // This is the partial amount
      dueDate: selectedPaymentDetails.dueDate,
      isPartial: true,
      fullAmount: paymentAmount // Use remaining amount if already partial
    });
    
    // Close modal
    setShowPartialPaymentModal(false);
  };

  // Format input as Rupiah
  const handlePartialPaymentInput = (text) => {
    // Reset error when user types
    setPartialPaymentError('');
    
    // Remove non-digit characters
    const numericValue = text.replace(/[^\d]/g, '');
    
    // Format as Rupiah
    if (numericValue === '') {
      setPartialPaymentAmount('');
    } else {
      const formattedValue = `Rp ${parseInt(numericValue, 10).toLocaleString('id-ID')}`;
      setPartialPaymentAmount(formattedValue);
    }
  };

  useEffect(() => {
    console.log('Detail Cicilan mounted with itemId:', itemId);
    if (itemId) {
      fetchCicilanDetail();
    }
  }, [itemId]);
  
  useEffect(() => {
    console.log('Cicilan state updated:', cicilan);
  }, [cicilan]);
  
  useEffect(() => {
    console.log('Payments state updated:', payments);
  }, [payments]);

  // Count unpaid or partial installments
  const unpaidCount = payments.filter(payment => payment.status !== 'paid').length;

  // Get payment status text and style
  const getPaymentStatusInfo = (status, sisaPembayaran) => {
    switch(status) {
      case 'paid':
        return { text: 'Sudah Dibayar', style: styles.paidStatus };
      case 'partial':
        return { 
          text: `Sebagian (Sisa: ${formatRupiah(sisaPembayaran)})`, 
          style: styles.partialStatus 
        };
      case 'late':
        return { text: 'Terlambat', style: styles.lateStatus };
      default:
        return { text: 'Belum Dibayar', style: styles.unpaidStatus };
    }
  };

  if (loading) {
    return (
      <View style={styles.centeredContainer}>
        <ActivityIndicator size="large" color="#1EAAA6" />
        <Text style={styles.loadingText}>Memuat data cicilan...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centeredContainer}>
        <Icon name="alert-circle-outline" size={60} color="#FF6B6B" />
        <Text style={styles.errorTitle}>Terjadi Kesalahan</Text>
        <Text style={styles.errorText}>{error}</Text>
        <Button 
          mode="contained" 
          style={styles.retryButton}
          onPress={fetchCicilanDetail}
          labelStyle={styles.buttonText}
        >
          Coba Lagi
        </Button>
      </View>
    );
  }

  return (
    <Provider>
      <View style={styles.container}>
        <ScrollView>
          {/* Header */}
          <ImageBackground source={require("../../assets/bground.png")} style={styles.headerBackground}>
            <View style={styles.header}>
              <TouchableOpacity style={styles.iconButton} onPress={() => navigation.goBack()}>
                <Icon name="arrow-left" size={24} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.headerTitle}>Cicilan Berjalan</Text>
              <TouchableOpacity style={styles.iconButton}>
                <Icon name="magnify" size={24} color="#fff" />
              </TouchableOpacity>
            </View>
          </ImageBackground>

          {/* Card Section */}
          <Card style={styles.card}>
            {cicilan && (
              <View>
                <Text style={styles.productTitle}>{cicilan.nama_barang}</Text>
                <View style={styles.productDetails}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Total Harga</Text>
                    <Text style={styles.detailValue}>{formatRupiah(cicilan.installment.total_harga) || formatRupiah(cicilan.installment.total_harga)}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Uang Muka</Text>
                    <Text style={styles.detailValue}>{formatRupiah(cicilan.installment.uang_muka) || formatRupiah(cicilan.installment.uang_muka)}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Durasi Cicilan</Text>
                    <Text style={styles.detailValue}>{cicilan.installment.durasi_cicilan} Bulan</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Cicilan per Bulan</Text>
                    <Text style={styles.detailValue}>{formatRupiah(cicilan.installment.cicilan_per_bulan) || formatRupiah(cicilan.installment.cicilan_per_bulan)}</Text>
                  </View>
                </View>

                <View style={styles.divider} />
                
                <View style={styles.paymentHeaderContainer}>
                  <Text style={styles.paymentHistoryTitle}>Riwayat Pembayaran</Text>
                  
                  {unpaidCount > 1 && (
                    <TouchableOpacity 
                      style={[
                        styles.bulkPayButton, 
                        bulkPaymentMode && styles.bulkPayButtonActive
                      ]} 
                      onPress={toggleBulkPaymentMode}
                    >
                      <Text style={[
                        styles.bulkPayButtonText,
                        bulkPaymentMode && styles.bulkPayButtonTextActive
                      ]}>
                        {bulkPaymentMode ? 'Batalkan' : 'Bayar Sekaligus'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>

                {bulkPaymentMode && (
                  <View style={styles.bulkPaymentInfo}>
                    <Text style={styles.bulkPaymentInfoText}>
                      Pilih tagihan yang ingin dilunasi sekaligus
                    </Text>
                    <Text style={styles.bulkPaymentSelectedInfo}>
                      {selectedPayments.length} tagihan dipilih ({formatRupiah(totalSelectedAmount)})
                    </Text>
                  </View>
                )}
                
                {payments.map((payment) => {
                  const statusInfo = getPaymentStatusInfo(payment.status, payment.sisa_pembayaran);
                  
                  return (
                    <View key={payment.id} style={styles.paymentItem}>
                      {bulkPaymentMode && payment.status !== 'paid' && (
                        <Checkbox
                          status={selectedPayments.includes(payment.id) ? 'checked' : 'unchecked'}
                          onPress={() => togglePaymentSelection(payment.id)}
                          color="#1EAAA6"
                        />
                      )}
                      <View style={{ flex: 1, marginLeft: bulkPaymentMode ? 10 : 0 }}>
                        <Text style={styles.paymentAmount}>
                          {payment.formattedAmount || formatRupiah(payment.amount)} ({payment.angsuran_ke}/{cicilan.installment.durasi_cicilan})
                        </Text>
                        <Text style={styles.paymentDate}>
                          Jatuh Tempo: {payment.formattedDueDate || formatDate(payment.dueDate)}
                        </Text>
                        {payment.status === 'partial' && (
                          <Text style={styles.paymentAmountRemaining}>
                            Sisa: {formatRupiah(payment.sisa_pembayaran)}
                          </Text>
                        )}
                      </View>
                      {!bulkPaymentMode && payment.status === 'paid' ? (
                        <Text style={statusInfo.style}>{statusInfo.text}</Text>
                      ) : !bulkPaymentMode && (
                        <View style={styles.paymentButtonsContainer}>
                          <TouchableOpacity 
                            onPress={() => processPayment(payment.id)} 
                            style={styles.payButton}
                          >
                            <Text style={styles.payButtonText}>
                              {payment.status === 'partial' ? 'Lunasi' : 'Bayar'}
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity 
                            onPress={() => handlePartialPayment(payment.id)} 
                            style={styles.partialPayButton}
                          >
                            <Text style={styles.partialPayButtonText}>Bayar Sebagian</Text>
                          </TouchableOpacity>
                        </View>
                      )}
                    </View>
                  );
                })}

                {bulkPaymentMode && selectedPayments.length > 0 && (
                  <Button
                    mode="contained"
                    style={styles.processMultipleButton}
                    labelStyle={styles.buttonText}
                    onPress={processBulkPayment}
                  >
                    Bayar {selectedPayments.length} Tagihan ({formatRupiah(totalSelectedAmount)})
                  </Button>
                )}
              </View>
            )}
          </Card>
        </ScrollView>

        {/* Modal for Bank Selection */}
        <Portal>
          <Modal visible={visible} onDismiss={() => setVisible(false)} contentContainerStyle={styles.modalContainer}>
            <Text style={styles.modalTitle}>Pilih Bank</Text>
            {banks.map((bank, index) => (
              <TouchableOpacity key={index} style={styles.bankItem} onPress={() => { setSelectedBank(bank); setVisible(false); }}>
                <Text style={styles.bankText}>{bank.name}</Text>
              </TouchableOpacity>
            ))}
          </Modal>
          
          {/* Modal for Partial Payment */}
          <Modal 
            visible={showPartialPaymentModal} 
            onDismiss={() => setShowPartialPaymentModal(false)} 
            contentContainerStyle={styles.modalContainer}
          >
            <Text style={styles.modalTitle}>Bayar Sebagian</Text>
            
            {selectedPaymentDetails && (
              <View style={styles.partialPaymentDetails}>
                <Text style={styles.partialPaymentInfoText}>
                  Angsuran ke-{selectedPaymentDetails.angsuran_ke} dari {cicilan?.installment.durasi_cicilan}
                </Text>
                
                {selectedPaymentDetails.status === 'partial' ? (
                  <Text style={styles.partialPaymentInfoText}>
                    Sisa tagihan: {formatRupiah(selectedPaymentDetails.sisa_pembayaran)}
                  </Text>
                ) : (
                  <Text style={styles.partialPaymentInfoText}>
                    Total tagihan: {selectedPaymentDetails.formattedAmount || formatRupiah(selectedPaymentDetails.amount)}
                  </Text>
                )}
                
                <Text style={styles.partialPaymentLabel}>Masukkan jumlah yang ingin dibayarkan:</Text>
                <TextInput
                  style={[
                    styles.partialPaymentInput,
                    partialPaymentError ? styles.partialPaymentInputError : null
                  ]}
                  value={partialPaymentAmount}
                  onChangeText={handlePartialPaymentInput}
                  keyboardType="numeric"
                  placeholder="Rp 0"
                />
                
                {partialPaymentError ? (
                  <Text style={styles.partialPaymentErrorText}>{partialPaymentError}</Text>
                ) : (
                  <Text style={styles.partialPaymentNote}>
                    Pembayaran sebagian akan mengurangi nilai tagihan bulan ini.
                  </Text>
                )}
              </View>
            )}
            
            <View style={styles.modalButtonsRow}>
              <Button 
                mode="outlined" 
                style={styles.cancelButton}
                onPress={() => setShowPartialPaymentModal(false)}
              >
                Batal
              </Button>
              <Button 
                mode="contained" 
                style={styles.confirmButton}
                onPress={processPartialPayment}
                disabled={!partialPaymentAmount}
              >
                Lanjutkan
              </Button>
            </View>
          </Modal>
        </Portal>
      </View>
    </Provider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  centeredContainer: {
    flex: 1,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30
  },
  errorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30
  },
  emptyStateText: {
    fontSize: 14,
    color: '#A0A0A0',
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 20
  },
  headerBackground: {
    height: 180,
    paddingBottom: 20,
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
    marginTop: -100,
    minHeight: 600
  },
  productTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333'
  },
  productDetails: {
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8
  },
  detailLabel: {
    fontSize: 14,
    color: '#666'
  },
  detailValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333'
  },
  divider: {
    height: 1,
    backgroundColor: '#E0E0E0',
    marginVertical: 15
  },
  paymentHeaderContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  paymentHistoryTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333'
  },
  bulkPayButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1EAAA6',
  },
  bulkPayButtonActive: {
    backgroundColor: '#F8F9FA',
    borderColor: '#FF6B6B',
  },
  bulkPayButtonText: {
    color: '#1EAAA6',
    fontSize: 12,
    fontWeight: 'bold',
  },
  bulkPayButtonTextActive: {
    color: '#FF6B6B',
  },
  bulkPaymentInfo: {
    backgroundColor: '#F9F9F9',
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
  },
  bulkPaymentInfoText: {
    fontSize: 14,
    color: '#666',
  },
  bulkPaymentSelectedInfo: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1EAAA6',
    marginTop: 5,
  },
  paymentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0'
  },
  paymentAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333'
  },
  paymentDate: {
    fontSize: 12,
    color: '#666',
    marginTop: 4
  },
  paymentAmountRemaining: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#FF9800',
    marginTop: 4
  },
  paidStatus: {
    color: '#1EAAA6',
    fontWeight: 'bold'
  },
  partialStatus: {
    color: '#FF9800',
    fontWeight: 'bold'
  },
  lateStatus: {
    color: '#FF6B6B',
    fontWeight: 'bold'
  },
  unpaidStatus: {
    color: '#666',
    fontWeight: 'bold'
  },
  // Updated payment button styles
  paymentButtonsContainer: {
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: 5
  },
  payButton: {
    backgroundColor: '#1EAAA6',
    paddingVertical: 6,
    paddingHorizontal: 15,
    borderRadius: 20,
    minWidth: 100,
    alignItems: 'center'
  },
  partialPayButton: {
    backgroundColor: 'white',
    paddingVertical: 6,
    paddingHorizontal: 15,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1EAAA6',
    minWidth: 100,
    alignItems: 'center'
  },
  partialPayButtonText: {
    color: '#1EAAA6',
    fontWeight: 'bold',
    fontSize: 13
  },
  payButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 13
  },
  processMultipleButton: {
    backgroundColor: '#1EAAA6',
    marginTop: 10,
    marginBottom: 20,
    borderRadius: 30,
  },
  modalContainer: {
    backgroundColor: "white",
    padding: 20,
    marginHorizontal: 20,
    borderRadius: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 10,
    textAlign: "center",
  },
  bankItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  bankText: {
    fontSize: 16,
    color: "#333",
  },
  loadingText: {
    marginTop: 10,
    color: "#1EAAA6",
    fontSize: 16
  },
  errorTitle: {
    marginTop: 10,
    fontSize: 18,
    fontWeight: "bold",
    color: "#333"
  },
  errorText: {
    marginTop: 5,
    color: "#666",
    textAlign: "center",
    marginBottom: 20
  },
  retryButton: {
    backgroundColor: "#1EAAA6",
    paddingHorizontal: 30
  },
  buttonText: {
    color: 'white'
  },
  // Partial payment modal styles
  partialPaymentDetails: {
    marginTop: 10,
    marginBottom: 20
  },
  partialPaymentInfoText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5
  },
  partialPaymentLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 15,
    marginBottom: 5
  },
  partialPaymentInput: {
    backgroundColor: '#F9F9F9',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    borderRadius: 5,
    marginVertical: 10,
    height: 45
  },
  partialPaymentInputError: {
    borderColor: '#FF6B6B',
    backgroundColor: '#FFF5F5'
  },
  partialPaymentErrorText: {
    fontSize: 12,
    color: '#FF6B6B',
    marginTop: 5
  },
  partialPaymentNote: {
    fontSize: 12,
    color: '#777',
    fontStyle: 'italic',
    marginTop: 5
  },
  modalButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20
  },
  cancelButton: {
    flex: 1,
    marginRight: 10,
    borderColor: '#999'
  },
  confirmButton: {
    flex: 1,
    marginLeft: 10,
    backgroundColor: '#1EAAA6'
  }
});

export default DetailCicilan;